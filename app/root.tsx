import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse, useRouteLoaderData } from 'react-router';
import type { Route } from './+types/root';
import geistSans from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url';
import geistMono from '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url';
import { themeFromCookie, type Theme } from './features/review/theme.ts';
import './styles/tokens.css';
import './styles/app.css';
import './features/review/portfolio.css';

export const links: Route.LinksFunction = () => [
  { rel: 'preload', href: geistSans, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
];

// Self-hosted under the family names the tokens use (--font-sans / --font-mono).
const fontFaces = `
@font-face { font-family: Geist; src: url(${geistSans}) format('woff2'); font-weight: 100 900; font-style: normal; font-display: swap; }
@font-face { font-family: 'Geist Mono'; src: url(${geistMono}) format('woff2'); font-weight: 100 900; font-style: normal; font-display: swap; }
`;

export function loader({ request }: Route.LoaderArgs) {
  const cookie = request.headers.get('Cookie');
  return { theme: themeFromCookie(cookie), hidden: cookie?.split(/;\s*/).includes('nf-hide=1') ?? false };
}

export function Layout({ children }: { children: React.ReactNode }) {
  // The chosen theme is set on the server so the page never flashes the other one.
  // No attribute means "match system" (prefers-color-scheme), as tokens.css expects.
  const data = useRouteLoaderData<typeof loader>('root');
  const theme: Theme = data?.theme ?? 'system';
  return (
    <html lang="en-GB" data-theme={theme === 'system' ? undefined : theme}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <style dangerouslySetInnerHTML={{ __html: fontFaces }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const status = isRouteErrorResponse(error) ? error.status : 500;
  const message = isRouteErrorResponse(error) && typeof error.data === 'string'
    ? error.data
    : 'Something went wrong while preparing the review. Nothing was changed.';
  return (
    <main className="error-page">
      <h1>{status === 404 ? 'Not found' : status === 400 ? 'Check the address' : 'The review is unavailable'}</h1>
      <p>{message}</p>
      <p><a href="/sample/today">Open the sample’s Today</a></p>
    </main>
  );
}
