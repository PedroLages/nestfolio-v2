import type { Route } from './+types/sample.today';
import { reviewPage } from '../features/review/review-page.server.ts';
import { PortfolioPage } from '../features/review/PortfolioPage.tsx';

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData ? `Today · ${loaderData.today.day.short} · Sample · Nestfolio` : 'Today · Nestfolio' },
];
export const loader = ({ request }: Route.LoaderArgs) => reviewPage(request);
export default function SampleToday({ loaderData }: Route.ComponentProps) {
  return <PortfolioPage view={loaderData} />;
}
