import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { invite } from '../scripts/invite.ts';
import { sql } from './db.ts';

test('invitation code opens only the private workspace and revocation reaches an open browser', async ({
  page,
  request,
}) => {
  const email = 'pilot-' + randomUUID() + '@example.test';
  const uid = await invite(email, 'Private pilot test');
  const [member] = await sql<{ workspace_id: string }>(
    'select workspace_id from workspace_members where user_id=$1',
    [uid],
  );
  try {
    const mailbox = process.env.MAILPIT_URL!;
    let id = '';
    await expect
      .poll(async () => {
        const res = await request.get(mailbox + '/api/v1/search', { params: { query: 'to:' + email } });
        id = (await res.json()).messages?.[0]?.ID ?? '';
        return Boolean(id);
      })
      .toBe(true);
    const mail = await (await request.get(mailbox + '/api/v1/message/' + id)).json();
    const code = String(mail.Text || mail.HTML).match(/\b\d{6}\b/)?.[0];
    if (!code) throw Error('Invitation email does not contain its six-digit code.');
    await page.goto('/settings');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'I already have a code' }).click();
    await page.getByLabel('Sign-in code').fill(code);
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    await expect(page.getByLabel('Workspace name', { exact: true })).toHaveValue('Private pilot test');
    await page.getByLabel('Display name', { exact: true }).fill('Pilot tester');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByRole('status')).toHaveText('Profile saved.');
    await sql('delete from workspace_members where user_id=$1', [uid]);
    await expect(page.getByRole('heading', { name: 'Workspace access ended' })).toBeVisible({
      timeout: 15000,
    });
  } finally {
    await sql('delete from workspaces where id=$1', [member.workspace_id]);
    await sql('delete from auth.users where id=$1', [uid]);
  }
});
