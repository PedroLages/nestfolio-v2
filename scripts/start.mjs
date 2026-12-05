import express from 'express';
import { createRequestHandler } from '@react-router/express';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const build = await import('../build/server/index.js');
const app = express();
app.disable('x-powered-by');
app.use('/assets', express.static('build/client/assets', { immutable: true, maxAge: '1y' }));
app.use(express.static('build/client', { index: false, redirect: false }));
app.use((request, response, next) => {
  response.set({
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Request-ID': randomUUID(),
  });
  if (Number(request.get('Content-Length') ?? 0) > 2 * 1024 * 1024) return response.sendStatus(413);
  next();
});
app.use(createRequestHandler({ build, mode: 'production' }));
const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 3000);
const server = app.listen(port, host, () => console.log(`Nestfolio is running at http://${host}:${port}/`));
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
