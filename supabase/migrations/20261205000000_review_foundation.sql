-- Review foundation: workspaces, accounts, opening boundaries, ledger events with revisions,
-- and market data revisions. Terms follow GLOSSARY.md.
--
-- Ownership is enforced twice (ADR 0004/0005): the app checks it, and row-level security
-- checks it again for the `anon` and `authenticated` roles the server switches to per request
-- (app/server/db.server.ts). Workspace rows reference their workspace through composite
-- foreign keys, so a row can never point at another workspace's account or event.

-- Market data (reviewed by the operator; shared, not workspace data) ------------------------

create table public.market_data_revisions (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  illustrative boolean not null default false,
  published_at timestamptz not null default now()
);

create table public.instruments (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  name text not null,
  listing text not null,
  kind text not null check (kind in ('stock', 'etf')),
  currency char(3) not null,
  unique (listing)
);

-- A reporting day whose close is ready: every closing price and rate for it is in the revision.
create table public.market_sessions (
  market_data_revision_id uuid not null references public.market_data_revisions on delete cascade,
  day date not null,
  close_ready_at timestamptz not null,
  primary key (market_data_revision_id, day)
);

create table public.security_closes (
  id uuid primary key default gen_random_uuid(),
  market_data_revision_id uuid not null references public.market_data_revisions on delete cascade,
  instrument_id uuid not null references public.instruments,
  day date not null,
  price numeric not null check (price >= 0),
  currency char(3) not null,
  source text not null,
  unique (market_data_revision_id, instrument_id, day)
);

-- 1 base = rate × quote on `day`.
create table public.fx_rates (
  id uuid primary key default gen_random_uuid(),
  market_data_revision_id uuid not null references public.market_data_revisions on delete cascade,
  base_currency char(3) not null,
  quote_currency char(3) not null,
  day date not null,
  rate numeric not null check (rate > 0),
  source text not null,
  unique (market_data_revision_id, base_currency, quote_currency, day)
);

-- Workspaces ------------------------------------------------------------------------------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('sample', 'private')),
  market_data_revision_id uuid not null references public.market_data_revisions,
  created_at timestamptz not null default now()
);
create unique index one_sample_workspace on public.workspaces (kind) where kind = 'sample';

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  primary key (workspace_id, user_id)
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null,
  monogram text not null,
  source_kind text not null check (source_kind in ('connection', 'csv_import')),
  source_label text not null,
  position int not null default 0,
  unique (workspace_id, id),
  unique (workspace_id, slug)
);

-- The end-of-day starting point of an account's ledger history.
create table public.opening_boundaries (
  account_id uuid primary key,
  workspace_id uuid not null,
  day date not null,
  foreign key (workspace_id, account_id) references public.accounts (workspace_id, id) on delete cascade
);

create table public.opening_holdings (
  workspace_id uuid not null,
  account_id uuid not null references public.opening_boundaries on delete cascade,
  instrument_id uuid not null references public.instruments,
  quantity numeric not null,
  primary key (account_id, instrument_id),
  foreign key (workspace_id, account_id) references public.accounts (workspace_id, id) on delete cascade
);

create table public.opening_cash (
  workspace_id uuid not null,
  account_id uuid not null references public.opening_boundaries on delete cascade,
  currency char(3) not null,
  amount numeric not null,
  primary key (account_id, currency),
  foreign key (workspace_id, account_id) references public.accounts (workspace_id, id) on delete cascade
);

-- Ledger (ADR 0002): an event keeps its source event identity; its content lives in revisions.
create table public.ledger_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  account_id uuid not null,
  source text not null,
  source_event_id text not null,
  created_at timestamptz not null default now(),
  unique (account_id, source, source_event_id),
  unique (workspace_id, id),
  foreign key (workspace_id, account_id) references public.accounts (workspace_id, id) on delete cascade
);

create table public.ledger_revisions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  ledger_event_id uuid not null,
  revision int not null check (revision > 0),
  kind text not null check (kind in ('deposit', 'withdrawal', 'transfer')),
  day date not null,
  cash_amount numeric not null,
  currency char(3) not null,
  -- The other leg of a transfer between the investor's accounts (same workspace).
  counterpart_event_id uuid,
  reason text not null,
  recorded_at timestamptz not null default now(),
  unique (ledger_event_id, revision),
  foreign key (workspace_id, ledger_event_id) references public.ledger_events (workspace_id, id) on delete cascade,
  -- Deferred so deleting a workspace can remove both legs of a transfer in one transaction.
  foreign key (workspace_id, counterpart_event_id) references public.ledger_events (workspace_id, id)
    deferrable initially deferred,
  check (kind = 'transfer' or counterpart_event_id is null)
);

-- The current revision of each event.
create view public.current_ledger_revisions with (security_invoker = true) as
  select distinct on (r.ledger_event_id) r.*, e.account_id, e.source, e.source_event_id
  from public.ledger_revisions r
  join public.ledger_events e on e.id = r.ledger_event_id
  order by r.ledger_event_id, r.revision desc;

-- Row-level security ------------------------------------------------------------------------

-- Readable: the sample by anyone; a private workspace by its members.
create function public.can_read_workspace(target uuid) returns boolean
  language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = target
      and (w.kind = 'sample'
        or exists (select 1 from public.workspace_members m
                   where m.workspace_id = w.id and m.user_id = (select auth.uid())))
  );
$$;
revoke execute on function public.can_read_workspace(uuid) from public;
grant execute on function public.can_read_workspace(uuid) to anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['workspaces', 'accounts', 'opening_boundaries', 'opening_holdings',
                           'opening_cash', 'ledger_events', 'ledger_revisions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format(
      'create policy "read own or sample" on public.%I for select to anon, authenticated using (public.can_read_workspace(%s))',
      t, case when t = 'workspaces' then 'id' else 'workspace_id' end);
  end loop;

  foreach t in array array['market_data_revisions', 'instruments', 'market_sessions', 'security_closes', 'fx_rates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "reference data" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

alter table public.workspace_members enable row level security;
revoke all on public.workspace_members from anon, authenticated;
grant select on public.workspace_members to authenticated;
create policy "own memberships" on public.workspace_members for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.current_ledger_revisions from anon, authenticated;
grant select on public.current_ledger_revisions to anon, authenticated;
