import { privateAccess } from '../../server/auth.server.ts';
import { data } from 'react-router';
import { withReader } from '../../server/db.server.ts';
import {
  loadDailyReview,
  reviewNow,
  ReviewSelectionError,
  sampleWorkspace,
} from '../../server/review.server.ts';
import { selectionFrom } from './selection.ts';
import { portfolioView } from './portfolio-view.server.ts';
import { selectionView } from './selection-view.server.ts';
import { todayView } from '../today/today-view.server.ts';
import { holdingsView } from '../holdings/holdings-view.server.ts';
import { activityView } from '../activity/activity-view.server.ts';

export async function reviewPage(request: Request) {
  const url = new URL(request.url);
  try {
    const access = url.pathname.startsWith('/sample/') ? null : await privateAccess(request);
    return await withReader(
      access ? { kind: 'user', userId: access.user.id } : { kind: 'anon' },
      async (db) => {
        const workspace = access?.workspace ?? (await sampleWorkspace(db));
        if (!workspace) throw new ReviewSelectionError(404, 'The sample is unavailable.');
        const review = await loadDailyReview(db, workspace, selectionFrom(url), reviewNow());
        const portfolio = portfolioView(review);
        const holding = url.searchParams.get('holding');
        const detail = holding === null ? null : portfolio.positions.find((p) => p.id === holding);
        if (holding !== null && !detail)
          throw new ReviewSelectionError(404, 'The holding is unavailable in this selection.');
        const positions = portfolio.positions.map(
          ({ id, symbol, name, kind, logo, gain, value, weight, quantity, price, dayMove, since }) => ({
            id,
            symbol,
            name,
            kind,
            logo,
            gain,
            value,
            weight,
            quantity,
            price,
            dayMove,
            since,
          }),
        );
        const page = url.pathname
          .replace(/\.data$/, '')
          .split('/')
          .at(-1);
        const receipts: Record<string, string> = {};
        if (access && page === 'activity') {
          const { rows } = await db.query(
            `select r.id,o->>'event' as event from import_receipts r cross join lateral jsonb_array_elements(r.outcomes) o
          where r.workspace_id=$1 and o->>'status'='Posted' and o->>'event'=any($2::text[])`,
            [workspace.id, portfolio.activity.map((r) => r.id)],
          );
          for (const row of rows) receipts[row.event] = row.id;
        }
        return {
          receipts,
          selection: selectionView(review),
          today: todayView(review),
          holdings: page === 'holdings' ? holdingsView(review) : null,
          activity: page === 'activity' ? activityView(review, { sample: !access, receipts }) : null,
          detail,
          portfolio: {
            ...portfolio,
            positions:
              page === 'today'
                ? positions.map((p) => ({
                    ...p,
                    quantity: '',
                    price: '',
                    value: '',
                    weight: '',
                    since: '',
                    dayMove: '',
                  }))
                : positions,
            activity: page === 'activity' || page === 'accounts' ? portfolio.activity : [],
            accounts:
              page === 'accounts' || page === 'today'
                ? portfolio.accounts.map((a) => ({ ...a, cashBalances: [] }))
                : [],
          },
        };
      },
    );
  } catch (error) {
    if (error instanceof ReviewSelectionError) throw data(error.message, { status: error.status });
    throw error;
  }
}
