-- Activity coverage is established by source evidence, independently of market sessions.
alter table public.accounts add column confirmed_through date;
