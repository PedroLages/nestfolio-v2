/**
 * Captures the in-scope Daily Review v4 boards (light and dark, desktop and phone) as the fixed
 * reference for the fidelity checklists in docs/design/verification/ (issue #35).
 *
 * The `.dc.html` boards need the Design canvas runtime. It is not in the repository: read
 * `artifact-type/dc-runtime.js` from the canvas artifact "Nestfolio — Daily Review redesign"
 * and pass its path. The boards themselves come from the 17:02 snapshot in backups/previews.
 *
 *   node scripts/capture-boards.ts /path/to/dc-runtime.js [board-name …]
 */
import { chromium } from '@playwright/test';
import http from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const boards = path.join(root, 'backups/previews/daily-review-v4');
const assets = path.join(root, 'backups/previews/dashboard/assets');
const out = path.join(root, 'docs/design/verification/boards');

/** Canvas upload addresses of the five holding logos (the `LOGO` map in Main and ContributionField). */
const blobs: Record<string, string> = {
  '2fa0c8e6b77e5241953af3ab885aa4c4': 'apple.png',
  d691d96b41dcd2a7255c0ddb912facb4: 'microsoft.png',
  '07371af54b6d52d684295b8f3ec4ed33': 'spacex.svg',
  '7566e0dbad889ede8f0f6e7dce418058': 'tesla.png',
  '97d30736cd0ecaa19be05d2cc05ec22d': 'vanguard.png',
};

type Capture = { name: string; light: string; dark: string | null; widths: number[]; height?: number };

/** Board name in the checklists → the canvas files that draw it, and the widths to capture. */
export const captures: Capture[] = [
  { name: 'today', light: 'Main', dark: 'MainDark', widths: [1440, 390] },
  { name: 'today-phone', light: 'Phone', dark: 'PhoneDark', widths: [390], height: 844 },
  { name: 'contribution-field', light: 'ContributionField', dark: 'ContributionFieldDark', widths: [1280] },
  { name: 'holdings', light: 'Holdings', dark: 'HoldingsDark', widths: [1440, 390] },
  { name: 'activity', light: 'Activity', dark: 'ActivityDark', widths: [1440, 390] },
  { name: 'accounts', light: 'Accounts', dark: 'AccountsDark', widths: [1440, 390] },
  { name: 'confirm-deposit', light: 'PhoneConfirm', dark: 'PhoneConfirmDark', widths: [390], height: 844 },
  { name: 'settings', light: 'Settings', dark: 'SettingsDark', widths: [1440, 390] },
  { name: 'sign-in', light: 'SignIn', dark: 'SignInDark', widths: [1440, 390] },
  ...['Entry', 'Email', 'Code', 'CodeError', 'Locked', 'SessionEnded', 'Empty', 'Add', 'Consent', 'Syncing', 'Awaiting', 'CsvMap', 'CsvPreview', 'Menu'].map(
    (screen): Capture => ({
      name: 'sign-in-phone-' + screen.replace(/[A-Z]/g, (c, i) => (i ? '-' : '') + c.toLowerCase()),
      light: 'PhoneAuth' + screen,
      dark: 'PhoneAuth' + screen + 'Dark',
      widths: [390],
      height: 844,
    }),
  ),
  { name: 'account-menu', light: 'AccountMenu', dark: null, widths: [360], height: 340 },
  { name: 'sample-today', light: 'MainSample', dark: null, widths: [1440, 390] },
  { name: 'sample-banner', light: 'SampleBanner', dark: null, widths: [1280], height: 56 },
];

async function serve(runtime: string) {
  const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const server = http.createServer(async (req, res) => {
    const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
    const file = url === '/support.js'
      ? runtime
      : url.startsWith('/_blob/')
        ? path.join(assets, blobs[url.slice(7)] ?? 'missing')
        : path.join(boards, path.basename(url));
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  return { server, origin: `http://127.0.0.1:${port}` };
}

async function main() {
  const [runtime, ...only] = process.argv.slice(2);
  if (!runtime) throw Error('Pass the path of the canvas runtime (dc-runtime.js).');
  await mkdir(out, { recursive: true });
  const { server, origin } = await serve(path.resolve(runtime));
  const browser = await chromium.launch();
  const manifest: Record<string, string> = {};
  try {
    for (const capture of captures.filter((c) => !only.length || only.includes(c.name))) {
      for (const [theme, file] of [['light', capture.light], ['dark', capture.dark]] as const) {
        if (!file) continue;
        manifest[file] = createHash('sha256').update(await readFile(path.join(boards, file + '.dc.html'))).digest('hex');
        for (const width of capture.widths) {
          const page = await browser.newPage({ viewport: { width, height: capture.height ?? 900 }, colorScheme: theme });
          await page.goto(`${origin}/${file}.dc.html`, { waitUntil: 'networkidle' });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(800);
          const target = path.join(out, `${capture.name}-${width}-${theme}.jpg`);
          await page.screenshot({ path: target, fullPage: !capture.height, type: 'jpeg', quality: 82 });
          await page.close();
          console.log(path.relative(root, target));
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  await writeFile(path.join(out, 'sources.json'), JSON.stringify(manifest, null, 2) + '\n');
}

await main();
