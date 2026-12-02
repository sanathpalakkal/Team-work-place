-- Run once in the SQL Editor of the Supabase project chosen for the task tracker.
-- This creates a new prefixed table; it does not change tourism website tables.
create table if not exists public.kuto_team_workspace (
 id integer primary key check (id = 1),
 version integer not null check (version > 0),
 document jsonb not null,
 updated_at timestamptz not null default now()
);
alter table public.kuto_team_workspace enable row level security;
revoke all on public.kuto_team_workspace from anon, authenticated;
grant select, insert, update on public.kuto_team_workspace to service_role;
-- No public policies: all access passes through authenticated Vercel API handlers.
