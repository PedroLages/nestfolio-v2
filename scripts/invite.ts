// Operator-only local command. Provision an empty workspace, then send the sign-in code.
import { pathToFileURL } from 'node:url';
import { authApi, sendCode } from '../app/server/auth.server.ts';
import { requireEnv } from '../app/server/env.server.ts';
import { getPool } from '../app/server/db.server.ts';

export async function invite(email: string, name: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name.trim())
    throw Error('Provide an email and workspace name.');
  const url = new URL(requireEnv('SUPABASE_URL'));
  if (!['127.0.0.1', 'localhost'].includes(url.hostname))
    throw Error('The pilot invitation command requires local Supabase.');
  const existing = await getPool().query('select id from auth.users where lower(email)=lower($1)', [email]);
  let userId = existing.rows[0]?.id;
  if (!userId) {
    const response = await authApi(
      'admin/users',
      { email, email_confirm: true },
      requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
    );
    if (!response.ok) throw Error('Could not provision the invited user.');
    userId = (await response.json()).id;
  }
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock(hashtext($1))', [userId]);
    const {
      rows: [member],
    } = await client.query('select workspace_id from workspace_members where user_id=$1', [userId]);
    if (!member) {
      const {
        rows: [revision],
      } = await client.query(
        "insert into market_data_revisions(label) values ('Awaiting first data') returning id",
      );
      const {
        rows: [workspace],
      } = await client.query(
        "insert into workspaces(kind,name,market_data_revision_id) values ('private',$1,$2) returning id",
        [name, revision.id],
      );
      await client.query('insert into workspace_members(workspace_id,user_id) values ($1,$2)', [
        workspace.id,
        userId,
      ]);
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
  await sendCode(email);
  return userId as string;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await invite(process.argv[2] ?? '', process.argv.slice(3).join(' '));
    console.log('Invitation prepared. Check the local inbox.');
  } finally {
    await getPool().end();
  }
}
