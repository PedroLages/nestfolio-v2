import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { createHash } from 'node:crypto';
import { privateAccess, sameOrigin, writeWorkspace } from '../server/auth.server.ts';
import { brokerConfiguration, retrieveReport } from '../server/ibkr/connection.server.ts';
import { publishCashReport } from '../server/ibkr/import.server.ts';

export async function loader({ request }: LoaderFunctionArgs) {
  const access = await privateAccess(request);
  const config = await brokerConfiguration(access.workspace.id);
  return { configured: Boolean(config), synthetic: Boolean(config?.syntheticReportFile) };
}
export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const { workspace } = await privateAccess(request);
  const config = await brokerConfiguration(workspace.id);
  if (!config) return 'Awaiting operator configuration for this workspace.';
  if ((await request.clone().formData()).get('consent') !== 'read')
    return 'Confirm read-only access to continue.';
  let xml: string;
  try {
    xml = await retrieveReport(config);
  } catch {
    return 'The broker report is unavailable. Try again after the report is ready.';
  }
  try {
    await writeWorkspace(request, async (db, id) => {
      const slug = 'ibkr-' + createHash('sha256').update(config.accountId).digest('hex').slice(0, 20);
      const {
        rows: [account],
      } = await db.query(
        `insert into accounts(workspace_id,slug,name,monogram,source_kind,source_label)
        values($1,$2,$3,'IB','connection',$4) on conflict(workspace_id,slug) do update set disconnected_at=null returning id`,
        [
          id,
          slug,
          config.accountName,
          config.syntheticReportFile ? 'IBKR · synthetic Flex report' : 'IBKR · read-only Flex',
        ],
      );
      await publishCashReport(db, id, account.id, xml, config, config.opening, config.closing);
    });
  } catch (error) {
    if (error instanceof Response) throw error;
    return 'Awaiting verified data. The report could not be reconciled to its statement controls.';
  }
  throw redirect('/today');
}
export default function BrokerConnect() {
  const view = useLoaderData<typeof loader>();
  const status = useActionData<typeof action>();
  const nav = useNavigation();
  return (
    <section className="review-card">
      <h1>Connect Interactive Brokers</h1>
      <p>
        Read-only Flex access covers holdings, cash and activity. It cannot place trades, move money or change
        your account.
      </p>
      {view.synthetic && <p>Synthetic Flex report</p>}
      {!view.configured && <p>Awaiting operator configuration for this workspace.</p>}
      <Form method="post">
        <label>
          <input type="checkbox" required name="consent" value="read" /> Allow this read-only connection
        </label>
        <button disabled={!view.configured || nav.state !== 'idle'}>
          {nav.state === 'submitting' ? 'Syncing…' : 'Connect and sync'}
        </button>
      </Form>
      {nav.state === 'submitting' && (
        <p className="waiting-state" role="status">
          Syncing read-only activity…
        </p>
      )}
      {status && (
        <p className="waiting-state" role="status">
          {status}
        </p>
      )}
      <Link to="/settings">Back to Settings</Link>
    </section>
  );
}
