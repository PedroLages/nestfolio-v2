import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useLocation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from 'react-router';
import { useState } from 'react';
import { privateAccess, writeWorkspace } from '../server/auth.server.ts';
import { withReader } from '../server/db.server.ts';
import { selectionQuery } from '../features/review/selection.ts';
import { formatEur } from '../domain/format.ts';
import { useBalanceText } from '../features/review/display.tsx';
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export async function loader({ request, params }: LoaderFunctionArgs) {
  const access = await privateAccess(request);
  if (!uuid.test(params.event ?? '')) throw new Response('Event unavailable', { status: 404 });
  return withReader({ kind: 'user', userId: access.user.id }, async (db) => {
    const args = [access.workspace.id, params.event];
    const {
      rows: [event],
    } = await db.query(
      'select * from current_ledger_revisions where workspace_id=$1 and ledger_event_id=$2',
      args,
    );
    if (!event || event.kind === 'trade') throw new Response('Event unavailable', { status: 404 });
    const { rows: matches } = await db.query(
      `select r.ledger_event_id as id,a.name from current_ledger_revisions r join accounts a on a.id=r.account_id
      where r.workspace_id=$1 and r.account_id!=$2 and r.day=$3 and r.currency=$4 and r.cash_amount=-$5::numeric
      and (r.kind='unclassified' or r.counterpart_event_id=$6)`,
      [args[0], event.account_id, event.day, event.currency, event.cash_amount, args[1]],
    );
    const { rows: history } = await db.query(
      'select id,revision,reason,kind from ledger_revisions where workspace_id=$1 and ledger_event_id=$2 order by revision desc',
      args,
    );
    return {
      revision: event.id as string,
      reference: event.source_event_id as string,
      amount:
        event.currency === 'EUR' ? formatEur(event.cash_amount) : event.cash_amount + ' ' + event.currency,
      matches,
      history,
    };
  });
}
export async function action({ request, params }: ActionFunctionArgs) {
  const form = await request.formData();
  const choice = String(form.get('choice'));
  if (!uuid.test(params.event ?? '')) throw new Response('Event unavailable', { status: 404 });
  const result = await writeWorkspace(request, async (db, id) => {
    const {
      rows: [event],
    } = await db.query(
      'select * from current_ledger_revisions where workspace_id=$1 and ledger_event_id=$2',
      [id, params.event],
    );
    if (!event || event.kind === 'trade') throw new Response('Event unavailable', { status: 404 });
    if (event.id !== form.get('revision')) return 'The movement changed. Refresh before classifying it.';
    const paired = choice !== 'external';
    if (paired && !uuid.test(choice)) return 'Choose a matching cash movement.';
    if (paired) {
      const other = await db.query(
        `select from current_ledger_revisions where workspace_id=$1 and ledger_event_id=$2 and account_id<>$3
        and day=$4 and currency=$5 and cash_amount=-$6::numeric and (kind='unclassified' or counterpart_event_id=$7)`,
        [id, choice, event.account_id, event.day, event.currency, event.cash_amount, params.event],
      );
      if (!other.rowCount) return 'The matching movement is unavailable.';
    }
    const append = async (eventId: string, kind: string, other: string | null) => {
      await db.query(
        `insert into ledger_revisions(workspace_id,ledger_event_id,revision,kind,day,cash_amount,currency,counterpart_event_id,reason)
        select workspace_id,ledger_event_id,revision+1,$3,day,cash_amount,currency,$4,$5 from current_ledger_revisions where workspace_id=$1 and ledger_event_id=$2`,
        [id, eventId, kind, other, 'Investor classified the cash movement as ' + kind],
      );
    };
    if (event.counterpart_event_id && event.counterpart_event_id !== choice)
      await append(event.counterpart_event_id, 'unclassified', null);
    if (paired) await append(choice, 'transfer', event.ledger_event_id);
    await append(
      event.ledger_event_id,
      paired ? 'transfer' : event.cash_amount.startsWith('-') ? 'withdrawal' : 'deposit',
      paired ? choice : null,
    );
    return null;
  });
  if (result) return result;
  throw redirect('/activity' + selectionQuery(new URL(request.url).search));
}
export default function Classify() {
  const view = useLoaderData<typeof loader>();
  const error = useActionData<typeof action>();
  const [choice, select] = useState('external');
  const [confirm, setConfirm] = useState(false);
  const balance = useBalanceText();
  const loc = useLocation();
  return (
    <section className="review-card">
      <h1>{confirm ? 'Confirm classification' : 'Classify cash movement'}</h1>
      <p>
        {view.reference} · {balance(view.amount)}
      </p>
      <Form method="post">
        <input type="hidden" name="revision" value={view.revision} />
        <label>
          How should this count?{' '}
          <select
            name="choice"
            value={choice}
            onChange={(e) => {
              select(e.target.value);
              setConfirm(false);
            }}
          >
            <option value="external">External cash flow</option>
            {view.matches.map((row) => (
              <option key={row.id} value={row.id}>
                Transfer to or from {row.name}
              </option>
            ))}
          </select>
        </label>
        <p>
          {choice === 'external'
            ? 'This counts as money moved and is excluded from investment gain.'
            : 'Both legs cancel across these accounts. In one account the transfer counts as money moved.'}
        </p>
        {confirm ? (
          <button>Save classification</button>
        ) : (
          <button type="button" onClick={() => setConfirm(true)}>
            Review answer
          </button>
        )}
      </Form>
      {error && <p role="alert">{error}</p>}
      <details open={loc.hash.startsWith('#revision-') || undefined}>
        <summary>Revision history</summary>
        {view.history.map((r) => (
          <p key={r.revision} id={'revision-' + r.id}>
            {r.revision} · {r.kind} · {r.reason}
          </p>
        ))}
      </details>
      {loc.hash.startsWith('#revision-') && loc.hash !== '#revision-' + view.revision && (
        <Link to={loc.pathname + '#revision-' + view.revision}>Current revision</Link>
      )}
      <Link to={'/activity' + loc.search}>Back to Activity</Link>
    </section>
  );
}
