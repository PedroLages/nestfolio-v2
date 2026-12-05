-- A committed receipt owns its row evidence and outlives the upload draft.
alter table public.import_receipts drop constraint import_receipts_workspace_id_account_id_draft_id_fkey;
alter table public.import_receipts add foreign key(workspace_id,account_id)
  references public.accounts(workspace_id,id) on delete cascade;

-- Authenticated and anonymous API readers cannot open expired draft contents by UUID.
drop policy "workspace import" on public.import_drafts;
create policy "read recent workspace draft" on public.import_drafts for select to authenticated
  using(created_at > now()-interval '24 hours' and exists(
    select from public.workspace_members m where m.workspace_id=import_drafts.workspace_id and m.user_id=auth.uid()));

-- Sessions may contain the availability date of a private statement.
do $$
declare t text;
begin
  foreach t in array array['market_sessions','security_closes','fx_rates','market_data_revisions'] loop
    execute format('drop policy "reference data" on public.%I',t);
    execute format('create policy "visible market revision" on public.%I for select to anon,authenticated using(
      exists(select from public.workspaces w where w.market_data_revision_id=%I.%I))',
      t,t,case when t='market_data_revisions' then 'id' else 'market_data_revision_id' end);
  end loop;
end $$;
