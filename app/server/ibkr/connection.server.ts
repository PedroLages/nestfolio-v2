import { readFile } from 'node:fs/promises';
import { createFlexClient, FLEX_POLL_LIMIT } from './transport.ts';
import { type ReportIdentity, type CashStatement } from './import.server.ts';
import { isIsoDay } from '../../domain/reporting-day.ts';

type Configuration = ReportIdentity & {
  workspaceId: string;
  accountName: string;
  opening: CashStatement;
  closing: CashStatement;
  syntheticReportFile?: string;
  queryId?: string;
  token?: string;
};
export async function brokerConfiguration(workspaceId: string): Promise<Configuration | null> {
  const file = process.env.NESTFOLIO_IBKR_CONFIG;
  if (!file) return null;
  let raw: string;
  try {
    raw = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
  const config = JSON.parse(raw) as Configuration;
  if (config.workspaceId !== workspaceId) return null;
  if (
    !isIsoDay(config.from) ||
    !isIsoDay(config.to) ||
    config.from > config.to ||
    !config.opening ||
    !config.closing
  )
    throw Error('Broker configuration requires dated statement controls.');
  return config;
}
export async function retrieveReport(config: Configuration) {
  if (config.syntheticReportFile) return readFile(config.syntheticReportFile, 'utf8');
  if (!config.token || !config.queryId) throw Error('Broker configuration is incomplete.');
  const fetchReport = createFlexClient((request) => fetch(request));
  const options = { accountId: config.accountId, from: config.from, to: config.to, token: config.token };
  const result = await fetchReport({ ...options, queryId: config.queryId });
  if (result.kind !== 'reference') throw Error('Broker report request is unavailable.');
  for (let i = 0; i < FLEX_POLL_LIMIT; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2000 * (i + 1)));
    const report = await fetchReport({ ...options, reference: result.reference });
    if (report.kind === 'report') return report.xml;
    if (report.kind !== 'failure' || report.issue !== 'pending') break;
  }
  throw Error('The broker report is not ready.');
}
