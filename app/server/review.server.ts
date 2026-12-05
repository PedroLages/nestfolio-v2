/**
 * Review workflow: resolve the selection (day, accounts), load the authorized evidence for one
 * workspace, and call the financial core. Loaders call this; pages render its result only.
 */
import { scopedDailyResult, type DailyResultInput, type ScopedDailyResult } from '../domain/daily-result.ts';
import { isIsoDay, latestCompletedDay, previousReportingDay } from '../domain/reporting-day.ts';
import type { Db } from './db.server.ts';

export type ReviewAccount = {
  id: string;
  slug: string;
  name: string;
  monogram: string;
  sourceLabel: string;
  sourceKind: 'connection' | 'csv_import';
  confirmedThrough: string | null;
};
export type ReviewWorkspace = {
  id: string;
  name: string;
  kind: 'sample' | 'private';
  marketDataRevisionId: string;
};

export type DailyReview = {
  workspace: ReviewWorkspace;
  accounts: ReviewAccount[];
  /** Accounts in the portfolio scope, in display order. */
  scope: ReviewAccount[];
  day: string;
  latestCompletedDay: string;
  /** Market data that backs the figures is illustrative (the sample), not real closes. */
  illustrative: boolean;
  result: ScopedDailyResult;
  history: ScopedDailyResult[];
  pendingDays: string[];
  inputs: DailyResultInput;
};

export class ReviewSelectionError extends Error {
  readonly status: 400 | 404;
  constructor(status: 400 | 404, message: string) {
    super(message);
    this.status = status;
  }
}

/** The clock for "latest completed day". NESTFOLIO_NOW (ISO instant) pins it in dev and tests. */
export function reviewNow(): Date {
  const pinned = process.env.NESTFOLIO_NOW;
  return pinned ? new Date(pinned) : new Date();
}

export async function sampleWorkspace(db: Db): Promise<ReviewWorkspace | null> {
  const { rows } = await db.query(
    `select id, name, kind, market_data_revision_id as "marketDataRevisionId" from workspaces where kind = 'sample'`,
  );
  return rows[0] ?? null;
}

export async function loadDailyReview(
  db: Db,
  workspace: ReviewWorkspace,
  selection: { day: string | null; accounts: string | null },
  now: Date,
): Promise<DailyReview> {
  const [{ rows: accounts }, { rows: sessions }, { rows: revisionRows }] = await Promise.all([
    db.query(
      `select id, slug, name, monogram, confirmed_through as "confirmedThrough", source_label as "sourceLabel", source_kind as "sourceKind" from accounts where workspace_id = $1 order by position, name`,
      [workspace.id],
    ),
    db.query(
      `select day, close_ready_at as "closeReadyAt" from market_sessions where market_data_revision_id = $1 order by day`,
      [workspace.marketDataRevisionId],
    ),
    db.query(`select illustrative from market_data_revisions where id = $1`, [
      workspace.marketDataRevisionId,
    ]),
  ]);

  const latest = latestCompletedDay(now, sessions);
  if (!latest) throw new ReviewSelectionError(404, 'No reporting day has closed yet.');
  const completedDays: string[] = sessions
    .filter((session) => session.day <= latest && session.closeReadyAt <= now)
    .map((session) => session.day);

  let day = latest;
  if (selection.day !== null) {
    if (!isIsoDay(selection.day))
      throw new ReviewSelectionError(400, 'The day must be a date written as YYYY-MM-DD.');
    if (!completedDays.includes(selection.day)) {
      throw new ReviewSelectionError(404, `There is no completed close for ${selection.day}.`);
    }
    day = selection.day;
  }

  const scope = resolveScope(accounts, selection.accounts);
  const input = await loadInput(db, workspace, accounts, scope, latest, completedDays);
  const history = completedDays.map((date, index) =>
    scopedDailyResult({ ...input, day: date, previousDay: completedDays[index - 1] ?? null }),
  );
  return {
    workspace,
    accounts,
    scope,
    day,
    latestCompletedDay: latest,
    illustrative: revisionRows[0]?.illustrative === true,
    result: history[completedDays.indexOf(day)],
    history,
    inputs: input,
    pendingDays: sessions.filter((s) => !completedDays.includes(s.day)).map((s) => s.day),
  };
}

/** `accounts=all` (or absent) selects every account; otherwise a comma list of account slugs. */
function resolveScope(accounts: ReviewAccount[], requested: string | null): ReviewAccount[] {
  if (requested === null || requested === 'all') return accounts;
  const slugs = requested.split(',');
  const scope = accounts.filter((a) => slugs.includes(a.slug));
  if (!slugs.length || scope.length !== new Set(slugs).size) {
    throw new ReviewSelectionError(404, 'One or more of the selected accounts are not in this workspace.');
  }
  return scope;
}

async function loadInput(
  db: Db,
  workspace: ReviewWorkspace,
  accounts: ReviewAccount[],
  scope: ReviewAccount[],
  day: string,
  days: string[],
): Promise<DailyResultInput> {
  const [boundaries, holdings, cash, ledger, instruments, closes, fxRates] = await Promise.all([
    db.query(`select account_id as "accountId", day from opening_boundaries where workspace_id = $1`, [
      workspace.id,
    ]),
    db.query(
      `select account_id as "accountId", instrument_id as "instrumentId", quantity from opening_holdings where workspace_id = $1`,
      [workspace.id],
    ),
    db.query(`select account_id as "accountId", currency, amount from opening_cash where workspace_id = $1`, [
      workspace.id,
    ]),
    db.query(
      `select ledger_event_id as "eventId", id as "revisionId", account_id as "accountId", kind, day, source, source_event_id as reference, instrument_id as "instrumentId", quantity,
              cash_amount as "cashAmount", currency, counterpart_event_id as "counterpartEventId"
         from current_ledger_revisions where workspace_id = $1 and day <= $2 order by day, recorded_at, ledger_event_id`,
      [workspace.id, day],
    ),
    db.query(
      `select distinct i.id, i.currency, i.symbol, i.name, i.kind, i.listing from instruments i where i.id in (select instrument_id from opening_holdings where workspace_id=$1 union select instrument_id from current_ledger_revisions where workspace_id=$1 and instrument_id is not null)`,
      [workspace.id],
    ),
    db.query(
      `select id, instrument_id as "instrumentId", day, price, currency, source from security_closes
        where market_data_revision_id = $1 and day = any($2::date[])`,
      [workspace.marketDataRevisionId, days],
    ),
    db.query(
      `select id, base_currency as base, quote_currency as quote, day, rate, source from fx_rates
        where market_data_revision_id = $1 and day = any($2::date[])`,
      [workspace.marketDataRevisionId, days],
    ),
  ]);

  return {
    day,
    previousDay: previousReportingDay(day, days),
    reportingCurrency: 'EUR',
    scope: scope.map((a) => a.id),
    accounts: accounts.map((account) => {
      const boundary = boundaries.rows.find((b) => b.accountId === account.id);
      return {
        id: account.id,
        confirmedThrough: account.confirmedThrough,
        openingBoundary: boundary
          ? {
              day: boundary.day,
              holdings: holdings.rows.filter((h) => h.accountId === account.id),
              cash: cash.rows.filter((c) => c.accountId === account.id),
            }
          : null,
      };
    }),
    instruments: instruments.rows,
    ledger: ledger.rows,
    marketData: { closes: closes.rows, fxRates: fxRates.rows },
  };
}
