create table public.statement_checkpoints (
  workspace_id uuid not null,
  account_id uuid not null,
  day date not null,
  report_sha256 text not null,
  opening_day date not null,
  opening_cash jsonb not null,
  closing_cash jsonb not null,
  primary key (workspace_id,account_id,day),
  foreign key (workspace_id,account_id) references public.accounts(workspace_id,id) on delete cascade
);
alter table public.statement_checkpoints enable row level security;
revoke all on public.statement_checkpoints from anon, authenticated;
grant select on public.statement_checkpoints to authenticated;
create policy "read own statement checkpoints" on public.statement_checkpoints for select to authenticated
  using(exists(select from public.workspace_members m where m.workspace_id=statement_checkpoints.workspace_id and m.user_id=auth.uid()));
