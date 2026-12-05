/**
 * Per-worktree local Supabase stack.
 *
 * Several worktrees can run their own stack at once. Each worktree gets a slot (0–49), kept in
 * `.stack/slot`; the slot sets the Docker project id (`nestfolio-v2-s<slot>`) and a block of 20
 * ports from 56000 + 20 × slot. The checked-in `supabase/config.toml` is the template: this
 * script writes `.stack/supabase/config.toml` with the slot's ports, links the migrations,
 * and runs the Supabase CLI with `--workdir .stack`. `.env.local` receives the URLs and keys.
 *
 *   npm run stack:start     start (or reuse) this worktree's stack, write .env.local
 *   npm run stack:stop      stop it (data volume kept; `-- --no-backup` drops it)
 *   npm run stack:status    show URLs and keys
 *   npm run db:reset        reapply migrations and seed the read-only sample
 *
 * Choose a slot yourself with NESTFOLIO_STACK_SLOT=<0–49>; otherwise the first slot whose ports
 * are free is taken, starting from a hash of the worktree path.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const STACK = path.join(ROOT, '.stack');
const SLOT_FILE = path.join(STACK, 'slot');
const SLOTS = 50;
const BASE_PORT = 56000;
const PORTS_PER_SLOT = 20;

/** Offsets inside a slot's block. The app's port is part of the block so e2e runs never collide. */
export const OFFSETS = {
  api: 0, db: 1, shadow: 2, pooler: 3, studio: 4, inbucket: 5, analytics: 6, inspector: 7, app: 10,
} as const;

/** Services not needed by the app; keeps several stacks light. Override with NESTFOLIO_STACK_EXCLUDE. */
const EXCLUDE = process.env.NESTFOLIO_STACK_EXCLUDE
  ?? 'studio,imgproxy,storage-api,realtime,edge-runtime,logflare,vector,supavisor,postgres-meta';

export const portsFor = (slot: number) =>
  Object.fromEntries(Object.entries(OFFSETS).map(([k, o]) => [k, BASE_PORT + PORTS_PER_SLOT * slot + o])) as
    Record<keyof typeof OFFSETS, number>;
export const projectIdFor = (slot: number) => `nestfolio-v2-s${slot}`;

function portFree(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

async function slotFree(slot: number): Promise<boolean> {
  for (const port of Object.values(portsFor(slot))) if (!(await portFree(port))) return false;
  return true;
}

function projectRunning(slot: number): boolean {
  const out = execFileSync('docker', ['ps', '--format', '{{.Names}}'], { encoding: 'utf8' });
  return out.split('\n').some(name => name.endsWith(`_${projectIdFor(slot)}`));
}

async function resolveSlot(): Promise<number> {
  const requested = process.env.NESTFOLIO_STACK_SLOT;
  if (requested !== undefined) {
    const slot = Number(requested);
    if (!Number.isInteger(slot) || slot < 0 || slot >= SLOTS) throw new Error(`NESTFOLIO_STACK_SLOT must be 0–${SLOTS - 1}.`);
    return slot;
  }
  if (existsSync(SLOT_FILE)) return Number(readFileSync(SLOT_FILE, 'utf8').trim());
  const start = createHash('sha256').update(ROOT).digest().readUInt32BE(0) % SLOTS;
  for (let i = 0; i < SLOTS; i++) {
    const slot = (start + i) % SLOTS;
    if (await slotFree(slot)) return slot;
  }
  throw new Error('No free stack slot: every port block from 56000 to 56999 is in use.');
}

/** Rewrites the template's ports and project id for one slot. */
export function configFor(template: string, slot: number): string {
  const ports = portsFor(slot);
  const keys: Record<string, Partial<Record<string, number>>> = {
    api: { port: ports.api },
    db: { port: ports.db, shadow_port: ports.shadow },
    'db.pooler': { port: ports.pooler },
    studio: { port: ports.studio },
    inbucket: { port: ports.inbucket },
    analytics: { port: ports.analytics },
    edge_runtime: { inspector_port: ports.inspector },
  };
  const appUrl = `http://127.0.0.1:${ports.app}`;
  let section = '';
  return template.split('\n').map(line => {
    const header = line.match(/^\[([^\]]+)\]/);
    if (header) section = header[1];
    if (/^project_id\s*=/.test(line)) return `project_id = "${projectIdFor(slot)}"`;
    if (section === 'auth' && /^site_url\s*=/.test(line)) return `site_url = "${appUrl}"`;
    if (section === 'auth' && /^additional_redirect_urls\s*=/.test(line)) return `additional_redirect_urls = ["${appUrl}"]`;
    if (section === 'db.migrations' || section === 'db.seed') return line;
    const key = line.match(/^(\w+)\s*=/)?.[1];
    const port = key && keys[section]?.[key];
    return port ? `${key} = ${port}` : line;
  }).join('\n');
}

function prepare(slot: number) {
  const dir = path.join(STACK, 'supabase');
  mkdirSync(dir, { recursive: true });
  writeFileSync(SLOT_FILE, `${slot}\n`);
  writeFileSync(path.join(dir, 'config.toml'), configFor(readFileSync(path.join(ROOT, 'supabase/config.toml'), 'utf8'), slot));
  const templates = path.join(dir, 'templates');
  if (!existsSync(templates)) symlinkSync(path.join(ROOT, 'supabase/templates'), templates, 'dir');
  const migrations = path.join(dir, 'migrations');
  rmSync(migrations, { recursive: true, force: true });
  symlinkSync(path.join(ROOT, 'supabase/migrations'), migrations, 'dir');
}

function supabase(args: string[], options: { capture?: boolean } = {}): string {
  const result = spawnSync('supabase', [...args, '--workdir', STACK], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: options.capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.status !== 0) throw new Error(`supabase ${args.join(' ')} failed (exit ${result.status}).`);
  return result.stdout ?? '';
}

function writeEnv(slot: number) {
  const status = Object.fromEntries(
    supabase(['status', '-o', 'env'], { capture: true })
      .split('\n')
      .map(line => line.match(/^([A-Z_]+)="?(.*?)"?$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map(m => [m[1], m[2]]),
  );
  const ports = portsFor(slot);
  const env = {
    NESTFOLIO_STACK_SLOT: String(slot),
    DATABASE_URL: status.DB_URL,
    SUPABASE_URL: status.API_URL,
    SUPABASE_ANON_KEY: status.ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
    MAILPIT_URL: status.MAILPIT_URL ?? status.INBUCKET_URL ?? `http://127.0.0.1:${ports.inbucket}`,
    PORT: String(ports.app),
  };
  writeFileSync(
    path.join(ROOT, '.env.local'),
    `# Written by scripts/stack.ts for this worktree's stack (slot ${slot}). Do not commit.\n`
      + Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n',
  );
  return env;
}

async function main() {
  const [command = 'status', ...rest] = process.argv.slice(2);
  const slot = await resolveSlot();
  prepare(slot);
  const ports = portsFor(slot);
  switch (command) {
    case 'start': {
      if (!projectRunning(slot) && !(await slotFree(slot))) {
        throw new Error(`Ports ${ports.api}–${ports.api + PORTS_PER_SLOT - 1} are taken. Set NESTFOLIO_STACK_SLOT or delete .stack/slot.`);
      }
      supabase(['start', '-x', EXCLUDE]);
      const env = writeEnv(slot);
      console.log(`\nStack slot ${slot} (${projectIdFor(slot)}): API ${env.SUPABASE_URL}, DB port ${portsFor(slot).db}, mail ${env.MAILPIT_URL}, app port ${env.PORT}. Wrote .env.local.`);
      break;
    }
    case 'stop':
      supabase(['stop', ...rest]);
      break;
    case 'status':
      supabase(['status']);
      writeEnv(slot);
      break;
    case 'reset':
      supabase(['db', 'reset', '--local']);
      break;
    case 'slot':
      console.log(JSON.stringify({ slot, projectId: projectIdFor(slot), ports }));
      break;
    default:
      throw new Error(`Unknown command "${command}". Use start, stop, status, reset or slot.`);
  }
}

if (import.meta.main) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
