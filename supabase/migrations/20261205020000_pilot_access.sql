create schema if not exists pilot_private;
revoke all on schema pilot_private from public, anon, authenticated;
create table pilot_private.code_requests (
  address_hash text primary key,
  sent_at timestamptz not null default now(),
  attempts integer not null default 0,
  locked_until timestamptz,
  used boolean not null default false
);
alter table public.workspaces add column display_name text, add column picture bytea, add column picture_type text;
