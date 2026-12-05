/**
 * PostgreSQL access (ADR 0007: a standard driver and pool).
 *
 * Every request-scoped read runs in a transaction that switches to the `anon` or `authenticated`
 * role, so row-level security checks ownership again after the app's own checks (ADR 0004).
 * Never query workspace tables outside `withReader`; the pool's login role bypasses RLS.
 */
import pg from 'pg';
import { requireEnv } from './env.server.ts';

// Keep `date` columns as YYYY-MM-DD strings (reporting days are civil dates, not instants),
// and leave `numeric` as exact decimal strings (the pg default).
pg.types.setTypeParser(pg.types.builtins.DATE, value => value);

let pool: pg.Pool | undefined;

export function getPool(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: requireEnv('DATABASE_URL'), max: 10 });
  return pool;
}

/** Who the request reads as: the public sample visitor, or a signed-in user (#3). */
export type Reader = { kind: 'anon' } | { kind: 'user'; userId: string };
export type Db = Pick<pg.PoolClient, 'query'>;

export async function withReader<T>(reader: Reader, work: (db: Db) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('begin isolation level repeatable read read only');
    if (reader.kind === 'anon') {
      await client.query('set local role anon');
    } else {
      await client.query('set local role authenticated');
      await client.query(`select set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify({ sub: reader.userId, role: 'authenticated' }),
      ]);
    }
    const result = await work(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
