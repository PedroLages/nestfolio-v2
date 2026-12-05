import { redirect } from 'react-router';
import type { Route } from './+types/today';

/** Private Today. Until sign-in exists (#3) it opens the sample, keeping the selection. */
export function loader({ request }: Route.LoaderArgs) {
  return redirect(`/sample/today${new URL(request.url).search}`);
}
