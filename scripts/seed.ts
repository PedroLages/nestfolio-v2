/**
 * Seeds workspaces from sample definitions (app/sample/). Runs as the database owner, outside
 * row-level security, so it is a development and test tool only.
 *
 *   npm run db:seed                       replace the read-only sample (portfolio scenario)
 *   npm run db:seed -- --scenario <name>  seed the sample from another scenario (app/sample/scenarios.ts)
 *
 * Tests import `seedWorkspace` to create their own deterministic workspaces.
 */
import pg from 'pg';
import { loadLocalEnv } from '../app/server/env.server.ts';
import type { Sample } from '../app/sample/portfolio.ts';
import { scenario, scenarioNames } from '../app/sample/scenarios.ts';

type Queryable = Pick<pg.PoolClient, 'query'>;

/** Inserts one workspace with its market data revision, accounts, opening boundaries and ledger. */
export async function seedWorkspace(
  db: Queryable,
  sample: Sample,
  options: { kind: 'sample' | 'private'; name?: string },
): Promise<{ workspaceId: string; accountIds: Record<string, string> }> {
  const { marketData } = sample;
  const { rows: [revision] } = await db.query(
    'insert into market_data_revisions (label, illustrative) values ($1, $2) returning id',
    [marketData.label, marketData.illustrative],
  );

  const instrumentIds: Record<string, string> = {};
  for (const i of sample.instruments) {
    const { rows: [row] } = await db.query(
      `insert into instruments (symbol, name, listing, kind, currency) values ($1, $2, $3, $4, $5)
       on conflict (listing) do update set name = excluded.name returning id`,
      [i.symbol, i.name, i.listing, i.kind, i.currency],
    );
    instrumentIds[i.symbol] = row.id;
  }
  for (const s of marketData.sessions) {
    await db.query('insert into market_sessions values ($1, $2, $3)', [revision.id, s.day, s.closeReadyAt]);
  }
  for (const c of marketData.closes) {
    await db.query(
      `insert into security_closes (market_data_revision_id, instrument_id, day, price, currency, source)
       values ($1, $2, $3, $4, $5, $6)`,
      [revision.id, instrumentIds[c.symbol], c.day, c.price, c.currency, c.source],
    );
  }
  for (const r of marketData.fxRates) {
    await db.query(
      `insert into fx_rates (market_data_revision_id, base_currency, quote_currency, day, rate, source)
       values ($1, $2, $3, $4, $5, $6)`,
      [revision.id, r.base, r.quote, r.day, r.rate, r.source],
    );
  }

  const { rows: [workspace] } = await db.query(
    'insert into workspaces (name, kind, market_data_revision_id) values ($1, $2, $3) returning id',
    [options.name ?? sample.workspaceName, options.kind, revision.id],
  );
  const accountIds: Record<string, string> = {};
  for (const [position, a] of sample.accounts.entries()) {
    const { rows: [row] } = await db.query(
      `insert into accounts (workspace_id, slug, name, monogram, source_kind, source_label, position)
       values ($1, $2, $3, $4, $5, $6, $7) returning id`,
      [workspace.id, a.slug, a.name, a.monogram, a.sourceKind, a.sourceLabel, position],
    );
    accountIds[a.slug] = row.id;
  }
  for (const b of sample.openingBoundaries) {
    const accountId = accountIds[b.account];
    await db.query('insert into opening_boundaries values ($1, $2, $3)', [accountId, workspace.id, b.day]);
    for (const h of b.holdings) {
      await db.query('insert into opening_holdings values ($1, $2, $3, $4)', [workspace.id, accountId, instrumentIds[h.symbol], h.quantity]);
    }
    for (const c of b.cash) {
      await db.query('insert into opening_cash values ($1, $2, $3, $4)', [workspace.id, accountId, c.currency, c.amount]);
    }
  }

  const eventIds: Record<string, string> = {};
  for (const e of sample.ledger) {
    const { rows: [row] } = await db.query(
      `insert into ledger_events (workspace_id, account_id, source, source_event_id) values ($1, $2, $3, $4) returning id`,
      [workspace.id, accountIds[e.account], e.source, e.sourceEventId],
    );
    eventIds[e.sourceEventId] = row.id;
  }
  for (const e of sample.ledger) {
    await db.query(
      `insert into ledger_revisions (workspace_id, ledger_event_id, revision, kind, day, cash_amount, currency, counterpart_event_id, reason)
       values ($1, $2, 1, $3, $4, $5, $6, $7, 'Seeded sample')`,
      [workspace.id, eventIds[e.sourceEventId], e.kind, e.day, e.cashAmount, e.currency, e.counterpart ? eventIds[e.counterpart] : null],
    );
  }
  for (const account of sample.accounts) {
    await db.query('update accounts set confirmed_through = $1 where workspace_id = $2 and id = $3',
      [account.confirmedThrough ?? marketData.sessions.at(-1)?.day, workspace.id, accountIds[account.slug]]);
  }
  return { workspaceId: workspace.id, accountIds };
}

/** Replaces the read-only sample workspace in one transaction. */
export async function seedSample(databaseUrl: string, scenarioName = 'portfolio') {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query('begin');
    await client.query(
      `with sample as (delete from workspaces where kind = 'sample' returning market_data_revision_id)
       delete from market_data_revisions where id in (select market_data_revision_id from sample)`,
    );
    const seeded = await seedWorkspace(client, scenario(scenarioName), { kind: 'sample' });
    await client.query('commit');
    return seeded;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}

if (import.meta.main) {
  loadLocalEnv();
  const flag = process.argv.indexOf('--scenario');
  const name = flag === -1 ? 'portfolio' : process.argv[flag + 1];
  if (!scenarioNames.includes(name)) {
    console.error(`Unknown scenario "${name}". Known: ${scenarioNames.join(', ')}.`);
    process.exit(1);
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is not set. Run `npm run stack:start` first.');
    process.exit(1);
  }
  const { workspaceId } = await seedSample(url, name);
  console.log(`Seeded the read-only sample (${name}) as workspace ${workspaceId}.`);
}
