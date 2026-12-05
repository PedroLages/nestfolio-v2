import { seedSample } from '../scripts/seed.ts';

/** Every e2e run starts from a freshly seeded read-only sample. */
export default async function globalSetup() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Run `npm run stack:start` first.');
  await seedSample(url, 'portfolio');
}
