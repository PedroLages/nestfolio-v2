import { redirect } from 'react-router';
import { selectionQuery } from '../features/review/selection.ts';
import type { Route } from './+types/home';

export function loader({ request }: Route.LoaderArgs) {
  return redirect(`/sample/today${selectionQuery(new URL(request.url).search)}`);
}
