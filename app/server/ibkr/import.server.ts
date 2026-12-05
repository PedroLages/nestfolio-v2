import { createHash } from 'node:crypto';
import { D, decimal } from '../../domain/decimal.ts';
import { isIsoDay } from '../../domain/reporting-day.ts';
import { parseFlexXml } from './xml.ts';
import type pg from 'pg';

export type ReportIdentity = {
  accountId: string;
  from: string;
  to: string;
  listings?: Record<string, { listing: string; currency: string }>;
};
export type CashStatement = {
  day: string;
  readyAt?: string;
  cash: Record<string, string>;
  quantities: Record<string, string>;
};
const iso = (s: string) => (/^\d{8}$/.test(s) ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6) : '');

type Movement = {
  reference: string;
  day: string;
  amount: string;
  currency: string;
  contract?: string;
  quantity?: string;
};
export function reconcileCashReport(
  xml: string,
  identity: ReportIdentity,
  opening: CashStatement,
  closing: CashStatement,
) {
  const root = parseFlexXml(xml);
  const statement = root.children[0]?.children[0];
  if (
    root.children[0]?.name !== 'FlexStatements' ||
    root.children[0].children.length !== 1 ||
    statement?.name !== 'FlexStatement' ||
    statement.attrs.accountId !== identity.accountId ||
    iso(statement.attrs.fromDate) !== identity.from ||
    iso(statement.attrs.toDate) !== identity.to ||
    !isIsoDay(opening.day) ||
    !isIsoDay(closing.day) ||
    !isIsoDay(identity.from) ||
    new Date(Date.parse(opening.day + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10) !==
      identity.from ||
    closing.day !== identity.to ||
    !isIsoDay(iso(statement.attrs.whenGenerated?.split(';')[0] ?? '')) ||
    iso(statement.attrs.whenGenerated.split(';')[0]) <= identity.to
  )
    throw Error('Statement identity or date is unsupported.');
  const section = (name: string) => statement.children.find((c) => c.name === name);
  for (const name of ['TradeTransfers', 'CorporateActions', 'Transfers']) {
    if (section(name)?.children.length !== 0)
      throw Error('This report requires position or execution reconciliation.');
  }
  const events: Movement[] = (section('CashTransactions')?.children ?? []).map((row) => {
    const f = row.attrs;
    if (
      f.accountId !== identity.accountId ||
      row.name !== 'CashTransaction' ||
      f.type !== 'Deposits/Withdrawals' ||
      !f.transactionID ||
      !isIsoDay(iso(f.reportDate)) ||
      iso(f.reportDate) < identity.from ||
      iso(f.reportDate) > identity.to
    )
      throw Error('Unsupported cash transaction.');
    const amount = decimal(f.amount);
    if (amount.isZero()) throw Error('Cash movement has zero principal.');
    return {
      reference: f.transactionID,
      day: iso(f.reportDate),
      amount: amount.toFixed(),
      currency: f.currency,
    };
  });
  const tradeSection = section('Trades'),
    positionSection = section('OpenPositions');
  if (!tradeSection || !positionSection) throw Error('Missing execution or position section.');
  const quantities = new Map(Object.entries(opening.quantities).map(([id, q]) => [id, decimal(q)]));
  for (const row of tradeSection.children) {
    const f = row.attrs;
    if (
      row.name !== 'Trade' ||
      f.accountId !== identity.accountId ||
      f.assetCategory !== 'STK' ||
      f.levelOfDetail !== 'EXECUTION' ||
      f.multiplier !== '1' ||
      !identity.listings?.[f.conid] ||
      identity.listings[f.conid].currency !== f.currency ||
      !f.ibExecID ||
      !isIsoDay(iso(f.tradeDate)) ||
      iso(f.tradeDate) < identity.from ||
      iso(f.tradeDate) > identity.to ||
      f.ibCommissionCurrency !== f.currency
    )
      throw Error('Unsupported or unmatched execution.');
    const quantity = decimal(f.quantity),
      price = decimal(f.tradePrice, 'execution price', 'positive');
    const gross = quantity.times(price).negated();
    if (
      quantity.isZero() ||
      !gross.eq(decimal(f.proceeds)) ||
      !gross.plus(decimal(f.ibCommission)).plus(decimal(f.taxes)).eq(decimal(f.netCash))
    )
      throw Error('Execution amounts do not reconcile.');
    quantities.set(f.conid, (quantities.get(f.conid) ?? new D(0)).plus(quantity));
    events.push({
      reference: f.ibExecID,
      day: iso(f.tradeDate),
      currency: f.currency,
      amount: decimal(f.netCash).toFixed(),
      contract: f.conid,
      quantity: quantity.toFixed(),
    });
  }
  const reported = new Map<string, string>();
  for (const row of positionSection.children) {
    const f = row.attrs;
    if (
      row.name !== 'OpenPosition' ||
      f.accountId !== identity.accountId ||
      f.levelOfDetail !== 'SUMMARY' ||
      f.assetCategory !== 'STK' ||
      f.multiplier !== '1' ||
      iso(f.reportDate) !== closing.day ||
      identity.listings?.[f.conid]?.currency !== f.currency ||
      reported.has(f.conid)
    )
      throw Error('Unsupported closing position.');
    reported.set(f.conid, f.position);
  }
  for (const id of new Set([...quantities.keys(), ...reported.keys(), ...Object.keys(closing.quantities)])) {
    if (
      !identity.listings?.[id] ||
      !decimal(reported.get(id) ?? '0').eq(decimal(closing.quantities[id] ?? '0')) ||
      !(quantities.get(id) ?? new D(0)).eq(decimal(closing.quantities[id] ?? '0'))
    )
      throw Error('Position controls do not reconcile.');
  }
  const cash = section('CashReport')?.children;
  if (
    !cash?.length ||
    !section('CashTransactions') ||
    new Set(events.map((e) => e.reference)).size !== events.length
  )
    throw Error('Incomplete cash evidence.');
  const currencies = new Set<string>();
  for (const { attrs: f, name } of cash) {
    if (
      name !== 'CashReportCurrency' ||
      f.accountId !== identity.accountId ||
      !Object.hasOwn(opening.cash, f.currency) ||
      !Object.hasOwn(closing.cash, f.currency) ||
      f.levelOfDetail !== 'Currency' ||
      iso(f.fromDate) !== identity.from ||
      iso(f.toDate) !== identity.to ||
      currencies.has(f.currency)
    )
      throw Error('Incomplete native currency controls.');
    currencies.add(f.currency);
    const start = decimal(opening.cash[f.currency]),
      end = decimal(closing.cash[f.currency]);
    if (
      !start.eq(decimal(f.startingCash)) ||
      !end.eq(decimal(f.endingCash)) ||
      !events
        .filter((e) => e.currency === f.currency)
        .reduce((n, e) => n.plus(e.amount), start)
        .eq(end)
    )
      throw Error('Statement cash does not reconcile.');
  }
  if (
    events.some((e) => !currencies.has(e.currency)) ||
    Object.keys(opening.cash).length !== currencies.size ||
    Object.keys(closing.cash).length !== currencies.size
  )
    throw Error('Currency coverage is incomplete.');
  return events;
}

export async function publishCashReport(
  db: pg.PoolClient,
  workspace: string,
  account: string,
  xml: string,
  identity: ReportIdentity,
  opening: CashStatement,
  closing: CashStatement,
) {
  const events = reconcileCashReport(xml, identity, opening, closing);
  const {
    rows: [current],
  } = await db.query(
    'select confirmed_through from accounts where id=$1 and workspace_id=$2 and disconnected_at is null',
    [account, workspace],
  );
  if (!current) throw Error('Account unavailable.');
  if (
    current.confirmed_through &&
    current.confirmed_through !== opening.day &&
    current.confirmed_through !== closing.day
  )
    throw Error('An intervening reporting period needs evidence.');
  const {
    rows: [boundary],
  } = await db.query('select day from opening_boundaries where workspace_id=$1 and account_id=$2', [
    workspace,
    account,
  ]);
  const instruments = new Map<string, string>();
  for (const [contract, listing] of Object.entries(identity.listings ?? {})) {
    const {
      rows: [instrument],
    } = await db.query('select id from instruments where listing=$1 and currency=$2', [
      listing.listing,
      listing.currency,
    ]);
    if (!instrument) throw Error('A qualified listing is required.');
    instruments.set(contract, instrument.id);
  }
  if (!boundary) {
    await db.query('insert into opening_boundaries(account_id,workspace_id,day) values($1,$2,$3)', [
      account,
      workspace,
      opening.day,
    ]);
    for (const [currency, amount] of Object.entries(opening.cash))
      await db.query('insert into opening_cash values($1,$2,$3,$4)', [workspace, account, currency, amount]);
  }
  if (!boundary)
    for (const [contract, q] of Object.entries(opening.quantities))
      await db.query(
        'insert into opening_holdings(workspace_id,account_id,instrument_id,quantity) values($1,$2,$3,$4)',
        [workspace, account, instruments.get(contract), q],
      );
  for (const e of events) {
    const {
      rows: [prior],
    } = await db.query(
      "select e.id,r.day,r.currency,r.cash_amount,r.instrument_id,r.quantity from ledger_events e join ledger_revisions r on r.ledger_event_id=e.id and r.revision=1 where e.workspace_id=$1 and e.account_id=$2 and e.source='ibkr-flex' and e.source_event_id=$3",
      [workspace, account, e.reference],
    );
    if (prior) {
      if (
        prior.day !== e.day ||
        prior.currency !== e.currency ||
        !new D(prior.cash_amount).eq(e.amount) ||
        (prior.instrument_id ?? null) !== (e.contract ? instruments.get(e.contract) : null) ||
        (e.quantity ? !new D(prior.quantity ?? 0).eq(e.quantity) : prior.quantity !== null)
      )
        throw Error('Changed broker record needs review.');
      continue;
    }
    const {
      rows: [event],
    } = await db.query(
      "insert into ledger_events(workspace_id,account_id,source,source_event_id) values($1,$2,'ibkr-flex',$3) returning id",
      [workspace, account, e.reference],
    );
    await db.query(
      "insert into ledger_revisions(workspace_id,ledger_event_id,revision,day,kind,cash_amount,currency,instrument_id,quantity,reason) values($1,$2,1,$3,$6,$4,$5,$7,$8,'Read-only Flex activity')",
      [
        workspace,
        event.id,
        e.day,
        e.amount,
        e.currency,
        e.contract ? 'trade' : 'unclassified',
        e.contract ? instruments.get(e.contract) : null,
        e.quantity ?? null,
      ],
    );
  }
  // Check the full persisted ledger against the independent close on every import, including a retry.
  const values = await db.query(
    `select currency,sum(amount) as value from (
    select currency,amount from opening_cash where workspace_id=$1 and account_id=$2 union all
    select currency,cash_amount from current_ledger_revisions where workspace_id=$1 and account_id=$2 and day>$3 and day<=$4
    ) totals group by currency`,
    [workspace, account, boundary?.day ?? opening.day, closing.day],
  );
  if (
    values.rows.length !== Object.keys(closing.cash).length ||
    values.rows.some(
      (r) => !Object.hasOwn(closing.cash, r.currency) || !new D(r.value).eq(closing.cash[r.currency]),
    )
  )
    throw Error('Persisted ledger differs from independent close.');
  const positions = await db.query(
    `select instrument_id,sum(quantity) as quantity from (
       select instrument_id,quantity from opening_holdings where workspace_id=$1 and account_id=$2
       union all select instrument_id,quantity from current_ledger_revisions
       where workspace_id=$1 and account_id=$2 and day>$3 and day<=$4 and kind='trade'
     ) positions group by instrument_id having sum(quantity)<>0`,
    [workspace, account, boundary?.day ?? opening.day, closing.day],
  );
  const expected = new Map(
    Object.entries(closing.quantities)
      .filter(([, q]) => !decimal(q).isZero())
      .map(([contract, q]) => [instruments.get(contract), decimal(q)]),
  );
  if (
    positions.rows.length !== expected.size ||
    positions.rows.some((row) => !expected.get(row.instrument_id)?.eq(row.quantity))
  ) {
    throw Error('Persisted holdings differ from independent close.');
  }
  const digest = createHash('sha256').update(xml).digest('hex');
  const checkpoint = await db.query(
    `insert into statement_checkpoints(workspace_id,account_id,day,report_sha256,opening_day,opening_cash,closing_cash)
    values ($1,$2,$3,$4,$5,$6,$7) on conflict(workspace_id,account_id,day) do update set report_sha256=excluded.report_sha256
    where statement_checkpoints.opening_day=excluded.opening_day and statement_checkpoints.opening_cash=excluded.opening_cash
    and statement_checkpoints.closing_cash=excluded.closing_cash and statement_checkpoints.report_sha256=excluded.report_sha256 returning day`,
    [workspace, account, closing.day, digest, opening.day, opening.cash, closing.cash],
  );
  if (!checkpoint.rowCount) throw Error('Statement controls changed and require review.');
  // A qualified cash-only EUR close needs no price feed. Publication requires an explicit
  // availability instant for each statement and a market revision owned only by this workspace.
  if (
    !Object.keys(closing.quantities).length &&
    !Object.keys(opening.quantities).length &&
    Object.keys(closing.cash).every((currency) => currency === 'EUR')
  ) {
    for (const boundary of [opening, closing]) {
      if (!boundary.readyAt) continue;
      const ready = new Date(boundary.readyAt);
      if (
        !Number.isFinite(ready.getTime()) ||
        !/(Z|[+-]\d{2}:\d{2})$/.test(boundary.readyAt) ||
        new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(ready) < boundary.day
      )
        throw Error('Statement availability time is invalid.');
      await db.query(
        `insert into market_sessions(market_data_revision_id,day,close_ready_at)
        select w.market_data_revision_id,$2,$3 from workspaces w where w.id=$1 and w.kind='private'
          and not exists(select from workspaces other where other.id<>w.id and other.market_data_revision_id=w.market_data_revision_id)
        on conflict do nothing`,
        [workspace, boundary.day, boundary.readyAt],
      );
    }
  }
  await db.query('update accounts set confirmed_through=$3 where workspace_id=$1 and id=$2', [
    workspace,
    account,
    closing.day,
  ]);
}
