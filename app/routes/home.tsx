import { identity } from '../server/auth.server.ts';
import { redirect } from 'react-router';
import { selectionQuery } from '../features/review/selection.ts';
import type { Route } from './+types/home';

export async function loader({ request }: Route.LoaderArgs) {
  const prefix = await identity(request) ? '' : '/sample';
  return redirect(`${prefix}/today${selectionQuery(new URL(request.url).search)}`);
}
