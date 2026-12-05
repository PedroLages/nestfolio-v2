import { expect, type Page, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { invite } from '../scripts/invite.ts';
import { getPool } from '../app/server/db.server.ts';
import { seedWorkspace } from '../scripts/seed.ts';
import { scenario } from '../app/sample/scenarios.ts';

export async function pilotInvestor(name: string, fixture?: string) {
  const email = 'pilot-' + randomUUID() + '@example.test';
  const uid = await invite(email, name);
  const db = await getPool().connect();
  let workspaceId = '';
  try {
    await db.query('begin');
    const {
      rows: [membership],
    } = await db.query('select workspace_id from workspace_members where user_id=$1', [uid]);
    workspaceId = membership.workspace_id;
    if (fixture) {
      const seeded = await seedWorkspace(db, scenario(fixture), { kind: 'private', name });
      await db.query('delete from workspaces where id=$1', [workspaceId]);
      workspaceId = seeded.workspaceId;
      await db.query('insert into workspace_members values($1,$2)', [workspaceId, uid]);
    }
    await db.query('commit');
  } catch (error) {
    await db.query('rollback');
    throw error;
  } finally {
    db.release();
  }
  return {
    email,
    uid,
    workspaceId,
    async login(page: Page, request: APIRequestContext, path = '/today') {
      const mail = process.env.MAILPIT_URL!;
      let id = '';
      await expect
        .poll(async () => {
          id =
            (await (await request.get(mail + '/api/v1/search', { params: { query: 'to:' + email } })).json())
              .messages?.[0]?.ID ?? '';
          return Boolean(id);
        })
        .toBe(true);
      const message = await (await request.get(mail + '/api/v1/message/' + id)).json();
      const code = String(message.Text || message.HTML).match(/\b\d{6}\b/)?.[0];
      if (!code) throw Error('Invitation lacks its six-digit code.');
      await page.goto(path);
      await page.getByLabel('Email', { exact: true }).fill(email);
      await page.getByRole('button', { name: 'I already have a code' }).click();
      await page.getByLabel('Sign-in code').fill(code);
      await expect(page).not.toHaveURL(/sign-in/);
    },
    async remove() {
      await getPool().query('delete from workspaces where id=$1', [workspaceId]);
      await getPool().query('delete from auth.users where id=$1', [uid]);
    },
  };
}
