import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { configFor, portsFor, projectIdFor } from './stack.ts';

const template = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');

test('each slot gets its own project id and port block, so worktrees can run stacks side by side', () => {
  const one = configFor(template, 1);
  const two = configFor(template, 2);
  assert.match(one, /^project_id = "nestfolio-v2-s1"$/m);
  assert.match(two, /^project_id = "nestfolio-v2-s2"$/m);
  assert.deepEqual(portsFor(1), {
    api: 56020, db: 56021, shadow: 56022, pooler: 56023, studio: 56024, inbucket: 56025, analytics: 56026, inspector: 56027, app: 56030,
  });
  const ports = (config: string) => [...config.matchAll(/^\w*port = (\d+)$/gm)].map(m => Number(m[1]));
  assert.deepEqual(ports(one).sort(), Object.values(portsFor(1)).filter(p => p !== portsFor(1).app).sort());
  assert.equal(ports(one).filter(p => ports(two).includes(p)).length, 0);
  assert.notEqual(projectIdFor(1), projectIdFor(2));
});

test('auth redirects point at the slot\'s app port; migrations and seed settings are untouched', () => {
  const config = configFor(template, 3);
  assert.match(config, /^site_url = "http:\/\/127\.0\.0\.1:56070"$/m);
  assert.match(config, /^additional_redirect_urls = \["http:\/\/127\.0\.0\.1:56070"\]$/m);
  assert.match(config, /\[db\.seed\]\n#[^\n]*\nenabled = false/);
  assert.match(config, /^major_version = 17$/m);
});
