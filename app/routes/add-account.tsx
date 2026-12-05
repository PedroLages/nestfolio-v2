import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from 'react-router';
import { randomUUID } from 'node:crypto';
import { privateAccess, writeWorkspace } from '../server/auth.server.ts';
import { withReader } from '../server/db.server.ts';
import { trading212Rows, inspectRows, confirmImport, type Outcome } from '../server/imports.server.ts';
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export async function loader({ request }: LoaderFunctionArgs) {
  const access = await privateAccess(request);
  const q = new URL(request.url).searchParams;
  return withReader({ kind: 'user', userId: access.user.id }, async (db) => {
    const workspace = access.workspace.id;
    const accounts = (
      await db.query(
        "select id,name from accounts where workspace_id=$1 and source_kind='csv_import' and disconnected_at is null order by position,name",
        [workspace],
      )
    ).rows;
    const receipt = q.get('receipt'),
      draft = q.get('draft');
    let rows: Outcome[] = [];
    let destination = '';
    if (receipt || draft) {
      const id = (receipt ?? draft)!;
      if (!uuid.test(id)) throw new Response('Import unavailable', { status: 404 });
      const {
        rows: [record],
      } = await db.query(
        receipt
          ? 'select account_id,outcomes from import_receipts where workspace_id=$1 and id=$2'
          : "select account_id,rows from import_drafts where workspace_id=$1 and id=$2 and created_at > now()-interval '24 hours'",
        [workspace, id],
      );
      if (!record) throw new Response('Import unavailable', { status: 404 });
      destination = accounts.find((a) => a.id === record.account_id)?.name ?? 'Imported account';
      rows = receipt ? record.outcomes : await inspectRows(db, workspace, record.account_id, record.rows);
    }
    return {
      accounts,
      rows,
      destination,
      receipt,
      draft,
      broker: q.has('broker'),
      selected: q.get('account'),
    };
  });
}
export async function action({ request }: ActionFunctionArgs) {
  const form = await request.formData();
  const result = await writeWorkspace(request, async (db, id) => {
    await db.query(
      "delete from import_drafts where workspace_id=$1 and created_at<=now()-interval '24 hours'",
      [id],
    );
    if (form.get('intent') === 'post') {
      const draft = String(form.get('draft'));
      if (!uuid.test(draft)) throw new Response('Draft unavailable', { status: 404 });
      return { url: '/add-account?receipt=' + (await confirmImport(db, id, draft)) };
    }
    const file = form.get('file');
    if (!(file instanceof File) || !file.size || file.size > 1024 * 1024)
      return { error: 'Choose an activity CSV under 1 MB.' };
    let rows;
    try {
      rows = trading212Rows(await file.text());
    } catch {
      return { error: 'Check the Trading 212 CSV header and row format.' };
    }
    let account = String(form.get('account'));
    if (account === 'new') {
      const name = String(form.get('name') ?? '').trim();
      if (!name || name.length > 100) return { error: 'Enter an account name of up to 100 characters.' };
      const {
        rows: [a],
      } = await db.query(
        "insert into accounts(workspace_id,slug,name,monogram,source_kind,source_label) values ($1,$2,$3,$4,'csv_import','Trading 212 CSV') returning id",
        [id, 'csv-' + randomUUID(), name, name.slice(0, 2).toUpperCase()],
      );
      account = a.id;
    } else if (
      !uuid.test(account) ||
      !(
        await db.query(
          "select id from accounts where workspace_id=$1 and id=$2 and source_kind='csv_import' and disconnected_at is null",
          [id, account],
        )
      ).rowCount
    )
      throw new Response('Account unavailable', { status: 404 });
    const {
      rows: [draft],
    } = await db.query(
      'insert into import_drafts(workspace_id,account_id,rows) values ($1,$2,$3) returning id',
      [id, account, JSON.stringify(rows)],
    );
    return { url: '/add-account?draft=' + draft.id };
  });
  if (result.url) throw redirect(result.url);
  return result.error;
}
export default function AddAccount() {
  const view = useLoaderData<typeof loader>();
  const error = useActionData<typeof action>();
  const nav = useNavigation();
  return (
    <section className="review-card">
      <h1>
        {view.receipt
          ? 'Import receipt'
          : view.draft
            ? 'Preview import'
            : view.broker
              ? 'Read-only IBKR connection'
              : 'Add an account'}
      </h1>
      {view.receipt || view.draft ? (
        <>
          <p>Destination · {view.destination}</p>
          {view.rows.map((row) => (
            <p key={row.line}>
              Row {row.line} · {row.reference} · {row.status}{' '}
              {row.event && (
                <Link to={'/activity/' + row.event + '/classify#revision-' + row.revision}>
                  Ledger event and revisions
                </Link>
              )}
            </p>
          ))}
          {view.draft && (
            <Form method="post">
              <input type="hidden" name="draft" value={view.draft} />
              <button name="intent" value="post" disabled={nav.state !== 'idle'}>
                Confirm import
              </button>
            </Form>
          )}
          {view.receipt && (
            <p>Awaiting first data until a dated opening boundary and statement coverage are confirmed.</p>
          )}
        </>
      ) : view.broker ? (
        <>
          <p>
            The read-only connection reads holdings, cash and activity. It cannot place trades, move money or
            change your broker account.
          </p>
          <Link to="/broker-connect">Continue to IBKR setup</Link>
        </>
      ) : (
        <>
          <Link to="/add-account?broker=1">Connect Interactive Brokers</Link>
          <h2>Import Trading 212 CSV</h2>
          <Form method="post" encType="multipart/form-data" className="settings-form">
            <label>
              Destination account{' '}
              <select
                name="account"
                defaultValue={view.selected ?? (view.accounts.length ? view.accounts[0].id : 'new')}
              >
                <option value="new">New CSV account</option>
                {view.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              New account name <input name="name" defaultValue="Trading 212" />
            </label>
            <label>
              Activity CSV <input required name="file" type="file" accept=".csv,text/csv" />
            </label>
            <button disabled={nav.state !== 'idle'}>Preview import</button>
          </Form>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <Link to="/settings">Back to Settings</Link>
    </section>
  );
}
