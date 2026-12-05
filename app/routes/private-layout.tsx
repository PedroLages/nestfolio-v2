import { useLocation, useLoaderData, useRevalidator, type LoaderFunctionArgs } from 'react-router';
import { useEffect } from 'react';
import { withReader } from '../server/db.server.ts';
import { privateAccess } from '../server/auth.server.ts';
import { ReviewLayout } from '../features/review/ReviewLayout.tsx';
import { selectionQuery } from '../features/review/selection.ts';
export async function loader({ request }: LoaderFunctionArgs) {
  const { user, workspace } = await privateAccess(request);
  return withReader({ kind: 'user', userId: user.id }, async (db) => {
    const {
      rows: [row],
    } = await db.query(
      "select coalesce(nullif(display_name,''),name) as display,picture is not null as picture from workspaces where id=$1",
      [workspace.id],
    );
    return { name: workspace.name, display: String(row.display), picture: Boolean(row.picture) };
  });
}
export default function PrivateLayout() {
  const profile = useLoaderData<typeof loader>();
  const { revalidate } = useRevalidator();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void revalidate();
    }, 5000);
    const check = () => void revalidate();
    window.addEventListener('focus', check);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', check);
    };
  }, [revalidate]);
  return (
    <ReviewLayout session="private" profile={profile} selection={selectionQuery(useLocation().search)} />
  );
}
