import { parse } from 'csv-parse/sync';
import type pg from 'pg';
import { decimal } from '../domain/decimal.ts';
import { isIsoDay } from '../domain/reporting-day.ts';

export type CashRow = {
  line: number;
  reference: string;
  day: string;
  kind: string;
  currency: string;
  amount: string;
  problem?: string;
};
export type Outcome = CashRow & {
  status: 'New' | 'Duplicate' | 'Unsupported' | 'Conflict' | 'Posted';
  event?: string;
  revision?: string;
};
export function trading212Rows(text: string): CashRow[] {
  const records = parse(text, { bom: true, skip_empty_lines: true, max_record_size: 16000 }) as string[][];
  const header = records.shift() ?? [];
  const columns = ['Action', 'Time', 'ID', 'Total', 'Currency (Total)'];
  if (new Set(header).size !== header.length || columns.some((c) => !header.includes(c)))
    throw Error('Use a Trading 212 activity export with Action, Time, ID, Total and Currency (Total).');
  if (!records.length || records.length > 5000)
    throw Error('Choose a file containing 1 to 5,000 activity rows.');
  return records.map((record, index) => {
    const get = (name: string) => record[header.indexOf(name)]?.trim() ?? '';
    const action = get('Action'),
      day = get('Time').slice(0, 10),
      currency = get('Currency (Total)'),
      reference = get('ID');
    const kind =
      action === 'Deposit'
        ? 'deposit'
        : action === 'Withdrawal'
          ? 'withdrawal'
          : action === 'Transfer'
            ? 'unclassified'
            : '';
    const row = { line: index + 2, reference, day, currency, kind, amount: '' };
    if (!kind || !isIsoDay(day) || !/^[A-Z]{3}$/.test(currency) || !reference || reference.length > 160)
      return { ...row, problem: 'Unsupported activity or missing evidence' };
    try {
      const amount = decimal(get('Total'), 'Total');
      if (amount.isZero() || (kind === 'deposit' && amount.isNegative()))
        return { ...row, problem: 'Invalid cash amount' };
      return { ...row, amount: (kind === 'withdrawal' ? amount.abs().negated() : amount).toFixed() };
    } catch {
      return { ...row, problem: 'Invalid cash amount' };
    }
  });
}

export async function inspectRows(
  db: Pick<pg.PoolClient, 'query'>,
  workspace: string,
  account: string,
  rows: CashRow[],
): Promise<Outcome[]> {
  const { rows: posted } = await db.query(
    `select e.source_event_id,r.kind,r.currency,r.cash_amount,r.day,e.id as event,r.id as revision
    from ledger_events e join ledger_revisions r on r.ledger_event_id=e.id and r.revision=1
    where e.workspace_id=$1 and e.account_id=$2 and e.source='csv_import' and e.source_event_id=any($3)`,
    [workspace, account, rows.map((r) => r.reference)],
  );
  const existing = new Map(posted.map((row) => [row.source_event_id, row]));
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.reference, (counts.get(row.reference) ?? 0) + 1);
  return rows.map((row) => {
    if (row.problem) return { ...row, status: 'Unsupported' };
    if (counts.get(row.reference)! > 1) return { ...row, status: 'Conflict' };
    const prior = existing.get(row.reference);
    if (!prior) return { ...row, status: 'New' };
    const same =
      prior.day === row.day &&
      prior.kind === row.kind &&
      prior.currency === row.currency &&
      decimal(prior.cash_amount).eq(row.amount);
    return { ...row, status: same ? 'Duplicate' : 'Conflict', event: prior.event, revision: prior.revision };
  });
}
export async function confirmImport(db: pg.PoolClient, workspace: string, draftId: string) {
  const {
    rows: [receipt],
  } = await db.query('select id from import_receipts where workspace_id=$1 and draft_id=$2', [
    workspace,
    draftId,
  ]);
  if (receipt) return String(receipt.id);
  const {
    rows: [draft],
  } = await db.query(
    "select d.* from import_drafts d join accounts a on a.id=d.account_id and a.workspace_id=d.workspace_id where d.workspace_id=$1 and d.id=$2 and a.disconnected_at is null and d.created_at>now()-interval '24 hours'",
    [workspace, draftId],
  );
  if (!draft) throw new Response('Draft unavailable', { status: 404 });
  const outcomes = await inspectRows(db, workspace, draft.account_id, draft.rows);
  for (const row of outcomes.filter((row) => row.status === 'New')) {
    const {
      rows: [event],
    } = await db.query(
      "insert into ledger_events(workspace_id,account_id,source,source_event_id) values ($1,$2,'csv_import',$3) returning id",
      [workspace, draft.account_id, row.reference],
    );
    const {
      rows: [revision],
    } = await db.query(
      `insert into ledger_revisions(workspace_id,ledger_event_id,revision,kind,day,cash_amount,currency,reason)
      values ($1,$2,1,$3,$4,$5,$6,'Confirmed Trading 212 CSV import') returning id`,
      [workspace, event.id, row.kind, row.day, row.amount, row.currency],
    );
    row.status = 'Posted';
    row.event = event.id;
    row.revision = revision.id;
  }
  const {
    rows: [saved],
  } = await db.query(
    'insert into import_receipts(workspace_id,account_id,draft_id,outcomes) values($1,$2,$3,$4) returning id',
    [workspace, draft.account_id, draftId, JSON.stringify(outcomes)],
  );
  await db.query('delete from import_drafts where workspace_id=$1 and id=$2', [workspace, draftId]);
  return String(saved.id);
}
