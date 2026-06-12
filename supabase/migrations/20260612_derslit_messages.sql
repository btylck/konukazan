create table if not exists public.derslit_messages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  response_type text,
  created_at timestamptz not null default now()
);

create index if not exists derslit_messages_profile_created_idx
on public.derslit_messages(profile_id, created_at desc);

alter table public.derslit_messages enable row level security;

drop policy if exists "derslit messages clerk own all" on public.derslit_messages;
create policy "derslit messages clerk own all" on public.derslit_messages
for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

grant select, insert on public.derslit_messages to authenticated;
