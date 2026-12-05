// Confirm a first synthetic CSV close using independent EUR cash statements.
// The pilot CSV format currently covers cash movements only.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { getPool } from '../app/server/db.server.ts';
import { requireEnv } from '../app/server/env.server.ts';
import { decimal } from '../app/domain/decimal.ts';
import { isIsoDay } from '../app/domain/reporting-day.ts';

type Statement = { day: string; cashEUR: string; readyAt: string };
type Controls = {
  workspaceId: string;
  accountId: string;
  opening: Statement;
  closing: Statement;
  sourceReferences: string[];
};
export async function confirmCsvClose(controls: Controls) {
  if (!['localhost', '127.0.0.1'].includes(new URL(requireEnv('DATABASE_URL')).hostname))
    throw Error('A local pilot database is required.');
  const { workspaceId, accountId, opening, closing, sourceReferences } = controls;
  for (const statement of [opening, closing]) {
    if (
      !isIsoDay(statement.day) ||
      !/(Z|[+-]\d\d:\d\d)$/.test(statement.readyAt) ||
      !Number.isFinite(Date.parse(statement.readyAt)) ||
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date(statement.readyAt)) <
        statement.day
    )
      throw Error('A dated independent statement and availability time are required.');
    decimal(statement.cashEUR);
  }
  if (
    opening.day >= closing.day ||
    !Array.isArray(sourceReferences) ||
    sourceReferences.some((x) => typeof x !== 'string') ||
    new Set(sourceReferences).size !== sourceReferences.length
  )
    throw Error('Invalid coverage period or reference list.');
  const db = await getPool().connect();
  try {
    await db.query('begin');
    const {
      rows: [account],
    } = await db.query(
      `select a.confirmed_through,w.market_data_revision_id from workspaces w join accounts a on a.workspace_id=w.id
      where w.kind='private' and w.id=$1 and a.id=$2 and a.source_kind='csv_import' and a.disconnected_at is null for update of w,a`,
      [workspaceId, accountId],
    );
    if (
      account &&
      (
        await db.query('select from workspaces where id<>$1 and market_data_revision_id=$2', [
          workspaceId,
          account.market_data_revision_id,
        ])
      ).rowCount
    )
      throw Error('Choose a workspace-owned market revision.');
    if (!account) throw Error('Choose an active private CSV account.');
    const digest = createHash('sha256')
      .update(
        JSON.stringify([
          opening.day,
          decimal(opening.cashEUR).toFixed(),
          opening.readyAt,
          closing.day,
          decimal(closing.cashEUR).toFixed(),
          closing.readyAt,
          [...sourceReferences].sort(),
        ]),
      )
      .digest('hex');
    const prior = await db.query(
      'select report_sha256 from statement_checkpoints where workspace_id=$1 and account_id=$2 and day=$3',
      [workspaceId, accountId, closing.day],
    );
    if (prior.rows[0]?.report_sha256 === digest) {
      await db.query('commit');
      return;
    }
    if (account.confirmed_through || prior.rowCount)
      throw Error('A different or later statement requires reconciliation.');
    const posted = await db.query(
      `select source_event_id,currency,cash_amount,day from current_ledger_revisions where workspace_id=$1 and account_id=$2 and day <= $3`,
      [workspaceId, accountId, closing.day],
    );
    if (
      posted.rows.length !== sourceReferences.length ||
      posted.rows.some(
        (row) =>
          row.currency !== 'EUR' || row.day <= opening.day || !sourceReferences.includes(row.source_event_id),
      )
    )
      throw Error('Posted rows and period must match the independent statement references.');
    if (
      !posted.rows
        .reduce((value, row) => value.plus(row.cash_amount), decimal(opening.cashEUR))
        .eq(decimal(closing.cashEUR))
    )
      throw Error('Closing EUR cash does not reconcile.');
    await db.query('insert into opening_boundaries(account_id,workspace_id,day) values($1,$2,$3)', [
      accountId,
      workspaceId,
      opening.day,
    ]);
    await db.query("insert into opening_cash values($1,$2,'EUR',$3)", [
      workspaceId,
      accountId,
      opening.cashEUR,
    ]);
    await db.query('insert into statement_checkpoints values($1,$2,$3,$4,$5,$6,$7)', [
      workspaceId,
      accountId,
      closing.day,
      digest,
      opening.day,
      { EUR: opening.cashEUR },
      { EUR: closing.cashEUR },
    ]);
    for (const s of [opening, closing])
      await db.query(
        `insert into market_sessions values($1,$2,$3)
      on conflict(market_data_revision_id,day) do update set close_ready_at=greatest(excluded.close_ready_at,market_sessions.close_ready_at)`,
        [account.market_data_revision_id, s.day, s.readyAt],
      );
    await db.query('update accounts set confirmed_through=$1 where id=$2 and workspace_id=$3', [
      closing.day,
      accountId,
      workspaceId,
    ]);
    await db.query('commit');
  } catch (error) {
    await db.query('rollback');
    throw error;
  } finally {
    db.release();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await confirmCsvClose(JSON.parse(await readFile(process.argv[2], 'utf8')));
    console.log('Verified the synthetic CSV closing statement.');
  } finally {
    await getPool().end();
  }
}
