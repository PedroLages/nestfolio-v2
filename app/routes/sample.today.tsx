import { data } from 'react-router';
import type { Route } from './+types/sample.today';
import { TodayPage } from '../features/today/TodayPage.tsx';
import { selectionFrom } from '../features/review/selection.ts';
import { todayView } from '../features/today/today-view.server.ts';
import { withReader } from '../server/db.server.ts';
import { ReviewSelectionError, loadDailyReview, reviewNow, sampleWorkspace } from '../server/review.server.ts';

export const meta: Route.MetaFunction = ({ loaderData: view }) => [
  { title: view ? `Today · ${view.day.short} · Sample · Nestfolio` : 'Today · Sample · Nestfolio' },
];

export async function loader({ request }: Route.LoaderArgs) {
  try {
    return await withReader({ kind: 'anon' }, async db => {
      const workspace = await sampleWorkspace(db);
      if (!workspace) throw new ReviewSelectionError(404, 'The sample has not been seeded. Run `npm run db:reset`.');
      const review = await loadDailyReview(db, workspace, selectionFrom(new URL(request.url)), reviewNow());
      return todayView(review);
    });
  } catch (error) {
    if (error instanceof ReviewSelectionError) throw data(error.message, { status: error.status });
    throw error;
  }
}

export default function SampleToday({ loaderData }: Route.ComponentProps) {
  return <TodayPage view={loaderData} />;
}
