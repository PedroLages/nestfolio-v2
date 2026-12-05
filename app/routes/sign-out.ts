import { redirect, type ActionFunctionArgs } from 'react-router';
import { sameOrigin, identity, authApi, sessionHeader } from '../server/auth.server.ts';
export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const user = await identity(request);
  if (user) await authApi('logout', {}, user.token);
  return redirect('/sign-in', { headers: { 'Set-Cookie': sessionHeader(request) } });
}
