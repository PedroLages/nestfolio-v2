alter table public.ledger_revisions drop constraint ledger_revisions_kind_check;
alter table public.ledger_revisions add column instrument_id uuid references public.instruments,
  add column quantity numeric,
  add check(kind in ('deposit','withdrawal','transfer','unclassified','trade')),
  add check((kind='trade' and instrument_id is not null and quantity is not null and quantity<>0)
      or (kind<>'trade' and instrument_id is null and quantity is null));
-- Preserve the existing view's column order and its invoker permissions.
create or replace view public.current_ledger_revisions with(security_invoker=true) as
select distinct on(r.ledger_event_id)
 r.id,r.workspace_id,r.ledger_event_id,r.revision,r.kind,r.day,r.cash_amount,r.currency,
 r.counterpart_event_id,r.reason,r.recorded_at,e.account_id,e.source,e.source_event_id,r.instrument_id,r.quantity
from public.ledger_revisions r join public.ledger_events e on e.id=r.ledger_event_id order by r.ledger_event_id,r.revision desc;
grant insert on public.opening_holdings to nestfolio_pilot_writer;
create policy "private opening holdings" on public.opening_holdings for insert to nestfolio_pilot_writer
with check(public.is_private_member(workspace_id));
