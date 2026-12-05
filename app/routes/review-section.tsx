import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { reviewPage } from '../features/review/review-page.server.ts';
import { PortfolioPage } from '../features/review/PortfolioPage.tsx';
import { privateAccess } from '../server/auth.server.ts';
import { withReader } from '../server/db.server.ts';

export async function loader({ request }: LoaderFunctionArgs) {
  if (!new URL(request.url).pathname.startsWith('/sample/')) {
    const { user, workspace } = await privateAccess(request);
    const state = await withReader({ kind: 'user', userId: user.id }, async (db) => {
      const {
        rows: [row],
      } = await db.query(
        `select exists(select from accounts where workspace_id=$1) as accounts,
        exists(select from market_sessions where market_data_revision_id=$2 and close_ready_at<=now()) as sessions`,
        [workspace.id, workspace.marketDataRevisionId],
      );
      return row;
    });
    if (!state.accounts || !state.sessions)
      return { empty: true as const, hasAccounts: Boolean(state.accounts) };
  }
  return { empty: false as const, view: await reviewPage(request) };
}
export default function Section() {
  const data = useLoaderData<typeof loader>();
  if (data.empty)
    return (
      <section className="review-card">
        <h1>{data.hasAccounts ? 'Awaiting first data' : 'Your private workspace'}</h1>
        <p>
          {data.hasAccounts
            ? 'Your review opens once the first closing inputs are confirmed.'
            : 'Add your first account to start tracking holdings and cash.'}
        </p>
        <Link to={data.hasAccounts ? '/settings' : '/add-account'}>
          {data.hasAccounts ? 'Manage connected accounts' : 'Add your first account'}
        </Link>
      </section>
    );
  return <PortfolioPage view={data.view} />;
}
