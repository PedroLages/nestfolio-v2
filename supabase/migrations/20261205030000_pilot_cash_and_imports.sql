alter table public.ledger_revisions drop constraint ledger_revisions_kind_check;
alter table public.ledger_revisions add check (kind in ('deposit','withdrawal','transfer','unclassified'));
alter table public.accounts add column disconnected_at timestamptz;
create table public.import_drafts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  account_id uuid not null,
  rows jsonb not null,
  created_at timestamptz not null default now(),
  unique(workspace_id,account_id,id),
  foreign key(workspace_id,account_id) references public.accounts(workspace_id,id) on delete cascade
);
create table public.import_receipts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  account_id uuid not null,
  draft_id uuid not null unique,
  outcomes jsonb not null,
  created_at timestamptz not null default now(),
  foreign key(workspace_id,account_id,draft_id) references public.import_drafts(workspace_id,account_id,id) on delete cascade
);
do $$
declare t text;
begin
  foreach t in array array['import_drafts','import_receipts'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy "workspace import" on public.%I for select to authenticated using (exists(select from public.workspace_members m where m.workspace_id=%I.workspace_id and m.user_id=auth.uid()))',t,t);
  end loop;
end $$;
