import { DisplayControls } from '../features/review/display.tsx';
import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { privateAccess, sameOrigin, sessionHeader, writeWorkspace } from '../server/auth.server.ts';
import { withReader } from '../server/db.server.ts';

export async function loader({ request }: LoaderFunctionArgs) {
  const { user, workspace } = await privateAccess(request);
  const profile = await withReader(
    { kind: 'user', userId: user.id },
    async (db) => (await db.query('select display_name from workspaces where id=$1', [workspace.id])).rows[0],
  );
  const accounts = await withReader(
    { kind: 'user', userId: user.id },
    async (db) =>
      (
        await db.query(
          'select id,slug,name,source_kind,disconnected_at from accounts where workspace_id=$1 order by position',
          [workspace.id],
        )
      ).rows,
  );
  return {
    accounts,
    name: workspace.name,
    email: user.email,
    displayName: profile?.display_name as string | null,
  };
}
export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const form = await request.formData();
  const name = String(form.get('name') ?? '').trim();
  const intent = form.get('intent');
  if (intent === 'disconnect' || intent === 'remove') {
    return writeWorkspace(request, async (db, id) => {
      const account = String(form.get('account'));
      const args = [id, account];
      const result =
        intent === 'disconnect'
          ? await db.query(
              "update accounts set disconnected_at=now() where workspace_id=$1 and slug=$2 and source_kind='connection'",
              args,
            )
          : await db.query('delete from accounts where workspace_id=$1 and slug=$2 and name=$3', [
              ...args,
              name,
            ]);
      return result.rowCount ? 'Saved.' : 'The account name or selection did not match.';
    });
  }

  if (form.get('intent') === 'delete') {
    const result = await writeWorkspace(request, (db, id) =>
      db.query('delete from workspaces where id=$1 and name=$2', [id, String(form.get('name') ?? '')]),
    );
    if (!result.rowCount) return 'Enter the workspace name to confirm deletion.';
    throw redirect('/sign-in', { headers: { 'Set-Cookie': sessionHeader(request) } });
  }
  const display = String(form.get('display') ?? '').trim();
  if (!name || name.length > 100 || display.length > 100) return 'Use a name of up to 100 characters.';
  const picture = form.get('picture');
  let bytes: Buffer | null = null;
  let mime: string | null = null;
  if (picture instanceof File && picture.size) {
    if (picture.size > 1024 * 1024) return '⚠ Choose a PNG or JPEG under 1 MB.';
    bytes = Buffer.from(await picture.arrayBuffer());
    if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') mime = 'image/png';
    else if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') mime = 'image/jpeg';
    else return '⚠ Choose a PNG or JPEG image.';
  }
  await writeWorkspace(request, (db, id) =>
    db.query(
      'update workspaces set name=$2,display_name=$3,picture=coalesce($4,picture),picture_type=coalesce($5,picture_type) where id=$1',
      [id, name, display, bytes, mime],
    ),
  );
  return 'Profile saved.';
}
export default function Settings() {
  const profile = useLoaderData<typeof loader>();
  const message = useActionData<typeof action>();
  return (
    <>
      <header className="page-intro">
        <p>Settings · Private workspace</p>
        <h1 className="settings-title">Settings</h1>
      </header>
      <div className="settings-layout">
        <nav aria-label="Settings sections">
          {['Profile', 'Sign-in method', 'Connected accounts', 'Display', 'Delete workspace'].map(
            (name, i) => (
              <a key={name} href={'#setting-' + i}>
                {name}
              </a>
            ),
          )}
        </nav>
        <div className="settings-sections">
          <section className="review-card" id="setting-0">
            <h2>Profile</h2>
            <Form method="post" encType="multipart/form-data" className="settings-form">
              <label>
                Display name <input name="display" defaultValue={profile.displayName ?? ''} />
              </label>
              <label>
                Workspace name <input required name="name" defaultValue={profile.name} />
              </label>
              <label>
                Profile picture <input name="picture" type="file" accept="image/png,image/jpeg" />
              </label>
              <button>Save profile</button>
            </Form>
          </section>
          <section className="review-card" id="setting-1">
            <h2>Sign-in method</h2>
            <p>Emailed code · {profile.email}</p>
          </section>
          <section className="review-card" id="setting-2">
            <h2>Connected accounts</h2>
            <p>Connect an account or import activity to see your first close.</p>
            {profile.accounts.map((a) => (
              <details key={a.slug}>
                <summary>
                  {a.name} ·{' '}
                  {a.disconnected_at
                    ? 'Disconnected'
                    : a.source_kind === 'connection'
                      ? 'Read-only connection'
                      : 'CSV import'}
                </summary>
                <Link
                  to={a.source_kind === 'connection' ? '/broker-connect' : '/add-account?account=' + a.id}
                >
                  {a.source_kind === 'connection' ? 'Sync now' : 'Import new CSV'}
                </Link>
                <Form method="post">
                  <input type="hidden" name="account" value={a.slug} />
                  {a.source_kind === 'connection' && !a.disconnected_at && (
                    <>
                      <p>Disconnecting stops future syncs and keeps the existing ledger.</p>
                      <button name="intent" value="disconnect">
                        Disconnect
                      </button>
                    </>
                  )}
                  <label>
                    Type {a.name} to remove this account and its ledger <input name="name" />
                  </label>
                  <button name="intent" value="remove">
                    Remove account
                  </button>
                </Form>
              </details>
            ))}
            <Link to="/add-account">
              {profile.accounts.length ? 'Add an account' : 'Add your first account'}
            </Link>
          </section>
          <section className="review-card" id="setting-3">
            <h2>Display</h2>
            <DisplayControls />
          </section>
          <section className="review-card" id="setting-4">
            <h2>Delete workspace</h2>
            <Form method="post" className="settings-form">
              <label>
                Type {profile.name} to permanently delete this workspace <input required name="name" />
              </label>
              <button name="intent" value="delete">
                Delete workspace
              </button>
            </Form>
          </section>
          {message && <p role="status">{message}</p>}
        </div>
      </div>
    </>
  );
}
