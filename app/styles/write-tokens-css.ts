// Usage: npm run tokens — regenerates app/styles/tokens.css from app/styles/tokens.ts.
import { writeFileSync } from 'node:fs';
import { renderTokensCss } from './render-css.ts';

writeFileSync(new URL('./tokens.css', import.meta.url), renderTokensCss());
