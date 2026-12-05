import { existsSync } from 'node:fs';
import path from 'node:path';

/** Loads this worktree's `.env.local` (written by `npm run stack:start`) unless already set. */
export function loadLocalEnv(): void {
  if (process.env.DATABASE_URL) return;
  const file = path.resolve(process.cwd(), '.env.local');
  if (existsSync(file)) process.loadEnvFile(file);
}

export function requireEnv(name: string): string {
  loadLocalEnv();
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Run \`npm run stack:start\` to write .env.local.`);
  return value;
}
