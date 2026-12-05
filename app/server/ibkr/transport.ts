import { isIsoDay as validDate } from '../../domain/reporting-day.ts';
import { parseFlexXml } from './xml.ts';
const IBKR_FLEX_FILE_LIMIT = 2 * 1024 * 1024;
const endpoint = 'https://ndcdyn.interactivebrokers.com/AccountManagement/FlexWebService/';
const envelopeLimit = 64 * 1024;
const xmlDeclaration =
  /^<\?xml\s+version\s*=\s*(?:"1\.0"|'1\.0')(?:\s+encoding\s*=\s*(?:"UTF-8"|'UTF-8'))?(?:\s+standalone\s*=\s*(?:"(?:yes|no)"|'(?:yes|no)'))?\s*\?>\s*/i;
const requiredSections = [
  'AccountInformation',
  'CashReport',
  'StmtFunds',
  'OpenPositions',
  'Trades',
  'TradeTransfers',
  'CorporateActions',
  'CashTransactions',
  'Transfers',
  'SecuritiesInfo',
];

export type FlexIssue =
  | 'pending'
  | 'temporary'
  | 'throttled'
  | 'reconnect'
  | 'ip_restricted'
  | 'query'
  | 'stale_reference'
  | 'unavailable'
  | 'invalid_response'
  | 'invalid_envelope'
  | 'unreadable_response'
  | 'wrong_report'
  | 'interrupted';
export type FlexResult =
  | { kind: 'reference'; reference: string }
  | { kind: 'report'; xml: string }
  | { kind: 'failure'; issue: FlexIssue; code?: number };
export type FlexRequest = { token: string; accountId: string; from: string; to: string } & (
  { queryId: string } | { reference: string }
);
export type FlexTransport = (request: Request) => Promise<Response>;

export const FLEX_POLL_LIMIT = 5;
export const FLEX_POLL_WINDOW = 120_000;
export const FLEX_REQUEST_LEASE = 45_000;

/** Preserve IBKR's rolling request budget across generation and retrieval. */
export function flexRequestPacing(requests: readonly number[], now: number) {
  const recent = [...new Set(requests)]
    .filter((time) => time > now - 60_000)
    .sort((a, b) => a - b)
    .slice(-10);
  return {
    recent,
    nextAt: Math.max((recent.at(-1) ?? 0) + 1_000, recent.length >= 10 ? recent[0] + 60_000 : 0),
  };
}

const failure = (issue: FlexIssue, code?: number): FlexResult => ({ kind: 'failure', issue, code });

function providerFailure(code: number): FlexResult {
  if (code === 1019) return failure('pending', code);
  if (code === 1018) return failure('throttled', code);
  if ([1012, 1015].includes(code)) return failure('reconnect', code);
  if (code === 1013) return failure('ip_restricted', code);
  if ([1010, 1014, 1016].includes(code)) return failure('query', code);
  if (code === 1017) return failure('stale_reference', code);
  if ([1001, 1004, 1005, 1006, 1007, 1008, 1009, 1021].includes(code)) return failure('temporary', code);
  return failure('unavailable', code);
}

function envelope(xml: string, generating: boolean): FlexResult {
  if (Buffer.byteLength(xml) > envelopeLimit) return failure('unreadable_response');
  const root =
    /^<FlexStatementResponse(?:\s+timestamp\s*=\s*(?:"[^"<>&]*"|'[^'<>&]*'))?\s*>([\s\S]*)<\/FlexStatementResponse\s*>$/.exec(
      xml,
    );
  if (!root) return failure('invalid_envelope');
  const fields = new Map<string, string>();
  const field = /\s*<(Status|ReferenceCode|url|Url|ErrorCode|ErrorMessage)>([^<>]*)<\/\1>/y;
  let offset = 0;
  const body = root[1].trim();
  while (offset < body.length) {
    field.lastIndex = offset;
    const match = field.exec(body);
    if (!match || fields.has(match[1])) return failure('invalid_envelope');
    fields.set(match[1], match[2].trim());
    offset = field.lastIndex;
  }
  const status = fields.get('Status'),
    code = fields.get('ErrorCode'),
    reference = fields.get('ReferenceCode');
  if (generating && status === 'Success' && !code && reference && /^\d{1,40}$/.test(reference))
    return { kind: 'reference', reference };
  if ((status === 'Fail' || status === 'Warn') && code && /^\d{4}$/.test(code) && !reference)
    return providerFailure(Number(code));
  return failure('invalid_envelope');
}

function report(xml: string, expected: FlexRequest): FlexResult {
  try {
    const root = parseFlexXml(xml);
    const statements = root.children[0],
      statement = statements?.children[0];
    if (
      root.children.length !== 1 ||
      statements?.name !== 'FlexStatements' ||
      statements.attrs.count !== '1' ||
      statements.children.length !== 1 ||
      statement?.name !== 'FlexStatement'
    )
      return failure('wrong_report');
    const attrs = statement.attrs;
    if (
      attrs.accountId !== expected.accountId ||
      attrs.fromDate !== expected.from.replaceAll('-', '') ||
      attrs.toDate !== expected.to.replaceAll('-', '')
    )
      return failure('wrong_report');
    const generated = /^(\d{4})(\d{2})(\d{2});\d{6}$/.exec(attrs.whenGenerated ?? '');
    const generatedDate = generated?.slice(1, 4).join('-') ?? '';
    if (!validDate(generatedDate) || generatedDate <= expected.to) return failure('wrong_report');
    if (
      statement.children.length !== requiredSections.length ||
      requiredSections.some(
        (name) => statement.children.filter((section) => section.name === name).length !== 1,
      )
    )
      return failure('wrong_report');
    const info = statement.children.find((section) => section.name === 'AccountInformation');
    if (
      info?.attrs.accountId !== expected.accountId ||
      info.children.length ||
      statement.children.some((section) =>
        section.children.some(
          (row) =>
            row.children.length ||
            (row.attrs.accountId && row.attrs.accountId !== expected.accountId) ||
            row.attrs.model,
        ),
      )
    )
      return failure('wrong_report');
    return { kind: 'report', xml };
  } catch {
    return failure('invalid_response');
  }
}

async function readResponse(response: Response, limit: number): Promise<string | undefined> {
  const reader = response.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0,
    result = '',
    finished = false;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        result += decoder.decode();
        finished = true;
        return result;
      }
      size += chunk.value.byteLength;
      if (size > limit) return;
      result += decoder.decode(chunk.value, { stream: true });
      // Retrieval may return a small service envelope instead of the report.
      if (size > envelopeLimit && /^\s*(?:<\?xml[^?]*\?>\s*)?<FlexStatementResponse\b/.test(result)) return;
    }
  } finally {
    if (!finished) void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

/** The transport is deliberately required. No live adapter or application route is registered in this slice. */
export function createFlexClient(transport: FlexTransport) {
  return async (input: FlexRequest): Promise<FlexResult> => {
    const generating = 'queryId' in input;
    const url = new URL(generating ? 'SendRequest' : 'GetStatement', endpoint);
    url.searchParams.set('t', input.token);
    url.searchParams.set('q', generating ? input.queryId : input.reference);
    url.searchParams.set('v', '3');
    if (generating) {
      url.searchParams.set('fd', input.from.replaceAll('-', ''));
      url.searchParams.set('td', input.to.replaceAll('-', ''));
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const pending = async (): Promise<FlexResult> => {
        const response = await transport(
          new Request(url, {
            redirect: 'error',
            cache: 'no-store',
            signal: controller.signal,
            headers: { 'User-Agent': 'Nestfolio/0.1' },
          }),
        );
        if (response.redirected || (response.status >= 300 && response.status < 400)) {
          void response.body?.cancel().catch(() => {});
          return failure('invalid_response');
        }
        if (!response.ok) {
          void response.body?.cancel().catch(() => {});
          return failure(
            response.status === 429 ? 'throttled' : response.status >= 500 ? 'temporary' : 'unavailable',
          );
        }
        let body: string | undefined;
        try {
          body = await readResponse(response, generating ? envelopeLimit : IBKR_FLEX_FILE_LIMIT);
        } catch {
          return failure('unreadable_response');
        }
        if (!body?.trim()) return failure('unreadable_response');
        const xml = body.trim().replace(xmlDeclaration, '');
        if (generating || xml.startsWith('<FlexStatementResponse')) return envelope(xml, generating);
        return report(body, input);
      };
      const deadline = new Promise<FlexResult>((resolve) => {
        timer = setTimeout(() => {
          resolve(failure('interrupted'));
          controller.abort();
        }, 30_000);
      });
      return await Promise.race([pending(), deadline]);
    } catch {
      return failure('interrupted');
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  };
}
