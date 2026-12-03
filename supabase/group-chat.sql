-- Apply once in the task tracker's Supabase project. Safe to run again.
create table if not exists public.kuto_chat_messages (
  id bigint generated always as identity primary key,
  client_id uuid not null,
  author text not null,
  body text not null check (char_length(body) between 1 and 4000),
  unread_for text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (author, client_id)
);
create index if not exists kuto_chat_unread_idx on public.kuto_chat_messages using gin(unread_for);
alter table public.kuto_chat_messages enable row level security;
revoke all on public.kuto_chat_messages from public, anon, authenticated;
grant select, insert, update on public.kuto_chat_messages to service_role;
grant usage, select on sequence public.kuto_chat_messages_id_seq to service_role;

-- Remove only the signed-in recipient. Concurrent readers cannot clear each other's alerts.
create or replace function public.kuto_read_mention(message_id bigint, recipient text)
returns void language sql security invoker set search_path = '' as $$
  update public.kuto_chat_messages set unread_for = array_remove(unread_for, recipient)
  where id = message_id and unread_for @> array[recipient];
$$;
revoke all on function public.kuto_read_mention(bigint,text) from public, anon, authenticated;
grant execute on function public.kuto_read_mention(bigint,text) to service_role;
