import { createHash } from 'node:crypto';
import { redirect } from 'react-router';
import { getPool, withReader } from './db.server.ts';
import { requireEnv } from './env.server.ts';
import type { ReviewWorkspace } from './review.server.ts';

export const sessionCookie = 'nf-session';
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export function safeReturn(value: unknown) {
  if (typeof value !== 'string' || !/^\/(today|accounts|holdings|activity|settings)(\?|$)/.test(value))
    return '/today';
  const url = new URL(value, 'http://localhost');
  return url.pathname + url.search;
}
export async function authApi(path: string, body?: object, bearer?: string) {
  const key = requireEnv('SUPABASE_ANON_KEY');
  return fetch(requireEnv('SUPABASE_URL') + '/auth/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: key, Authorization: 'Bearer ' + (bearer ?? key), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('Origin');
  if (origin !== new URL(request.url).origin)
    throw new Response('Request origin is unavailable.', { status: 403 });
}
export function sessionHeader(request: Request, token = '', seconds = 0) {
  return `${sessionCookie}=${token}; Max-Age=${seconds}; Path=/; HttpOnly; SameSite=Lax${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
}
export async function identity(request: Request) {
  const token = request.headers
    .get('Cookie')
    ?.split(/;\s*/)
    .find((x) => x.startsWith(sessionCookie + '='))
    ?.slice(sessionCookie.length + 1);
  if (!token) return null;
  const response = await authApi('user', undefined, token);
  if (response.status === 401 || response.status === 403 || response.status === 400) return null;
  if (!response.ok) throw new Response('Sign-in service unavailable', { status: 503 });
  const user = (await response.json()) as { id: string; email: string };
  return { id: user.id, email: user.email, token };
}
export async function privateAccess(request: Request) {
  const user = await identity(request);
  const url = new URL(request.url);
  if (!user)
    throw redirect(
      '/sign-in?' +
        new URLSearchParams({ returnTo: safeReturn(url.pathname.replace(/\.data$/, '') + url.search) }),
    );
  const workspace = await withReader({ kind: 'user', userId: user.id }, async (db) => {
    const { rows } = await db.query<ReviewWorkspace>(
      `select w.id,w.name,w.kind,w.market_data_revision_id as "marketDataRevisionId"
      from workspaces w join workspace_members m on m.workspace_id=w.id where w.kind='private' and m.user_id=$1`,
      [user.id],
    );
    return rows[0];
  });
  if (!workspace) throw redirect('/access-ended');
  return { user, workspace };
}

const normalize = (email: string) => email.trim().toLowerCase();
export async function sendCode(email: string) {
  email = normalize(email);
  const key = hash(email);
  const sent = await getPool().query(
    `insert into pilot_private.code_requests(address_hash) values ($1)
    on conflict(address_hash) do update set sent_at=now(),used=false,
    attempts=case when code_requests.locked_until<=now() or code_requests.sent_at<now()-interval '10 minutes' then 0 else code_requests.attempts end,
    locked_until=null
    where code_requests.sent_at<now()-interval '30 seconds' and coalesce(code_requests.locked_until,'-infinity')<=now()
    returning sent_at`,
    [key],
  );
  if (sent.rowCount) {
    const response = await authApi('otp', { email, create_user: false });
    if (response.status >= 500) throw new Response('Email service unavailable', { status: 503 });
  }
}
export async function verifyCode(email: string, code: string) {
  const address_hash = hash(normalize(email));
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const {
      rows: [state],
    } = await client.query('select * from pilot_private.code_requests where address_hash=$1 for update', [
      address_hash,
    ]);
    const now = Date.now();
    let message = '';
    let session: { access_token: string; expires_in: number } | null = null;
    if (state?.locked_until?.getTime() > now)
      message = 'Code sign-in paused until ' + state.locked_until.toISOString();
    else if (state?.used) message = 'This code has already been used.';
    else if (!state || now - state.sent_at.getTime() >= 600000)
      message = 'This code has expired. Request a new code.';
    else {
      const response = await authApi('verify', { email: normalize(email), token: code, type: 'email' });
      if (response.ok) {
        session = await response.json();
        await client.query('update pilot_private.code_requests set used=true where address_hash=$1', [
          address_hash,
        ]);
      } else {
        if (response.status >= 500) throw new Response('Sign-in service unavailable', { status: 503 });
        const attempts = state.attempts + 1;
        const until = attempts >= 5 ? new Date(now + 900000) : null;
        await client.query(
          'update pilot_private.code_requests set attempts=$2,locked_until=$3 where address_hash=$1',
          [address_hash, attempts, until],
        );
        message = until
          ? 'Code sign-in paused until ' + until.toISOString()
          : `That code did not match. ${5 - attempts} attempts left.`;
      }
    }
    await client.query('commit');
    return { message, session };
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

// Hold the membership and workspace locks through the write. Every child query also scopes its records.
export async function writeWorkspace<T>(
  request: Request,
  work: (db: import('pg').PoolClient, id: string) => Promise<T>,
) {
  sameOrigin(request);
  const { workspace, user } = await privateAccess(request);
  const db = await getPool().connect();
  try {
    await db.query('begin');
    const active = await db.query(
      "select w.id from workspaces w join workspace_members m on m.workspace_id=w.id where w.kind='private' and w.id=$1 and m.user_id=$2 for update of w,m",
      [workspace.id, user.id],
    );
    if (!active.rowCount) throw new Response('Workspace access ended', { status: 403 });
    await db.query('set local role nestfolio_pilot_writer');
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: user.id, role: 'authenticated' }),
    ]);
    const result = await work(db, workspace.id);
    await db.query('commit');
    return result;
  } catch (error) {
    await db.query('rollback');
    throw error;
  } finally {
    db.release();
  }
}
