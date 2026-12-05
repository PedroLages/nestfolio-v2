-- Only the trusted app connection may SET ROLE to this writer. Browser JWTs use authenticated.
create role nestfolio_pilot_writer nologin inherit;
grant authenticated to nestfolio_pilot_writer;
grant nestfolio_pilot_writer to postgres;
create function public.is_private_member(target uuid) returns boolean language sql stable security definer
  set search_path='' as $$
    select exists(select from public.workspaces w join public.workspace_members m on m.workspace_id=w.id
      where w.id=target and w.kind='private' and m.user_id=(select auth.uid()));
$$;
revoke all on function public.is_private_member(uuid) from public;
grant execute on function public.is_private_member(uuid) to nestfolio_pilot_writer;

do $$
declare t text;
begin
  foreach t in array array['accounts','opening_boundaries','opening_cash','ledger_events','ledger_revisions',
    'import_drafts','import_receipts','statement_checkpoints','workspaces'] loop
    execute format('grant select,insert,update,delete on public.%I to nestfolio_pilot_writer',t);
    execute format('create policy "private pilot writes" on public.%I for all to nestfolio_pilot_writer using(public.is_private_member(%I)) with check(public.is_private_member(%I))',
      t,case when t='workspaces' then 'id' else 'workspace_id' end,case when t='workspaces' then 'id' else 'workspace_id' end);
  end loop;
end $$;

create function public.owns_market_revision(target uuid) returns boolean language sql stable security definer
  set search_path='' as $$
    select count(*)=1 and bool_and(public.is_private_member(w.id)) from public.workspaces w where w.market_data_revision_id=target;
$$;
revoke all on function public.owns_market_revision(uuid) from public;
grant execute on function public.owns_market_revision(uuid) to nestfolio_pilot_writer;
grant insert on public.market_sessions to nestfolio_pilot_writer;
create policy "publish private close" on public.market_sessions for insert to nestfolio_pilot_writer
  with check(public.owns_market_revision(market_data_revision_id));
