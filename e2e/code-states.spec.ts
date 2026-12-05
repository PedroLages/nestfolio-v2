import { expect, test } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import { pilotInvestor } from './pilot-fixture.ts';
import { sql } from './db.ts';

test('code request stays neutral and the code form explains expired, used and locked states', async ({
  page,
}) => {
  const investor = await pilotInvestor('Code states');
  const hash = createHash('sha256').update(investor.email).digest('hex');
  try {
    async function requestCode(email: string) {
      await page.goto('/sign-in');
      await page.getByLabel('Email', { exact: true }).fill(email);
      await page.getByRole('button', { name: 'Email a code' }).click();
      await expect(page.getByLabel('Sign-in code')).toBeVisible();
      return page.getByRole('status').innerText();
    }
    const unknown = await requestCode('absent-' + randomUUID() + '@example.test');
    expect(await requestCode(investor.email)).toBe(unknown);
    const field = page.getByLabel('Sign-in code');
    await sql(
      "update pilot_private.code_requests set sent_at=now()-interval '11 minutes' where address_hash=$1",
      [hash],
    );
    await field.fill('12-34-56');
    await expect(page.getByRole('status')).toContainText('expired');
    await expect(field).toBeFocused();
    await sql('update pilot_private.code_requests set used=true,sent_at=now() where address_hash=$1', [hash]);
    await field.fill('123456');
    await expect(page.getByRole('status')).toContainText('already been used');
    await sql('update pilot_private.code_requests set used=false where address_hash=$1', [hash]);
    for (let n = 4; n >= 0; n--) {
      await field.fill('000000');
      await expect(page.getByRole('status')).toContainText(n ? `${n} attempts left` : 'paused until');
    }
  } finally {
    await investor.remove();
  }
});
