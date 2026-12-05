import type { LoaderFunctionArgs } from 'react-router';
import { privateAccess } from '../server/auth.server.ts';
import { withReader } from '../server/db.server.ts';
export async function loader({ request }: LoaderFunctionArgs) {
  const { workspace, user } = await privateAccess(request);
  return withReader({ kind: 'user', userId: user.id }, async (db) => {
    const {
      rows: [row],
    } = await db.query("select picture,picture_type from workspaces where id=$1 and kind='private'", [
      workspace.id,
    ]);
    if (!row?.picture) throw new Response('Picture unavailable', { status: 404 });
    return new Response(new Uint8Array(row.picture), {
      headers: {
        'Content-Type': row.picture_type,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });
}
