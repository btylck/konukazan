create extension if not exists "pgcrypto";

alter table public.profiles add column if not exists clerk_user_id text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists updated_at timestamptz default now();

create temp table if not exists profile_duplicate_map (
  duplicate_id uuid primary key,
  keep_id uuid not null
) on commit drop;

insert into profile_duplicate_map (duplicate_id, keep_id)
with ranked as (
  select
    id,
    first_value(id) over (
      partition by clerk_user_id
      order by coalesce(updated_at, created_at) desc nulls last, created_at desc nulls last, id
    ) as keep_id,
    row_number() over (
      partition by clerk_user_id
      order by coalesce(updated_at, created_at) desc nulls last, created_at desc nulls last, id
    ) as rn
  from public.profiles
  where nullif(clerk_user_id, '') is not null
)
select id, keep_id
from ranked
where rn > 1 and id <> keep_id
on conflict (duplicate_id) do update set keep_id = excluded.keep_id;

insert into profile_duplicate_map (duplicate_id, keep_id)
with ranked as (
  select
    id,
    first_value(id) over (
      partition by lower(email)
      order by
        case when nullif(clerk_user_id, '') is not null then 0 else 1 end,
        coalesce(updated_at, created_at) desc nulls last,
        created_at desc nulls last,
        id
    ) as keep_id,
    row_number() over (
      partition by lower(email)
      order by
        case when nullif(clerk_user_id, '') is not null then 0 else 1 end,
        coalesce(updated_at, created_at) desc nulls last,
        created_at desc nulls last,
        id
    ) as rn
  from public.profiles
  where nullif(email, '') is not null
)
select id, keep_id
from ranked
where rn > 1 and id <> keep_id
on conflict (duplicate_id) do update set keep_id = excluded.keep_id;

insert into profile_duplicate_map (duplicate_id, keep_id)
with ranked as (
  select
    id,
    first_value(id) over (
      partition by lower(username)
      order by
        case when nullif(clerk_user_id, '') is not null then 0 else 1 end,
        coalesce(updated_at, created_at) desc nulls last,
        created_at desc nulls last,
        id
    ) as keep_id,
    row_number() over (
      partition by lower(username)
      order by
        case when nullif(clerk_user_id, '') is not null then 0 else 1 end,
        coalesce(updated_at, created_at) desc nulls last,
        created_at desc nulls last,
        id
    ) as rn
  from public.profiles
  where nullif(username, '') is not null
)
select id, keep_id
from ranked
where rn > 1 and id <> keep_id
on conflict (duplicate_id) do update set keep_id = excluded.keep_id;

update profile_duplicate_map m
set keep_id = m2.keep_id
from profile_duplicate_map m2
where m.keep_id = m2.duplicate_id;

do $$
declare
  fk record;
begin
  for fk in
    select
      conrelid::regclass as table_name,
      a.attname as column_name
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid
     and a.attnum = any(c.conkey)
    where c.contype = 'f'
      and c.confrelid = 'public.profiles'::regclass
  loop
    execute format(
      'update %s as t set %I = m.keep_id from profile_duplicate_map m where t.%I = m.duplicate_id',
      fk.table_name,
      fk.column_name,
      fk.column_name
    );
  end loop;
end $$;

delete from public.profiles p
using profile_duplicate_map m
where p.id = m.duplicate_id;

update public.profiles
set
  clerk_user_id = 'legacy:' || id::text,
  updated_at = now()
where nullif(clerk_user_id, '') is null;

update public.profiles
set
  email = nullif(trim(email), ''),
  username = nullif(lower(regexp_replace(username, '[^a-zA-Z0-9_]', '', 'g')), ''),
  display_name = nullif(trim(coalesce(display_name, name, full_name, username, email, 'Öğrenci')), ''),
  avatar_url = nullif(trim(avatar_url), ''),
  updated_at = coalesce(updated_at, now());

alter table public.profiles
  alter column clerk_user_id set not null;

alter table public.profiles
  drop constraint if exists profiles_clerk_user_id_unique;
drop index if exists profiles_clerk_user_id_unique;
alter table public.profiles
  add constraint profiles_clerk_user_id_unique unique (clerk_user_id);

create unique index if not exists profiles_email_unique
on public.profiles (lower(email))
where email is not null;

create unique index if not exists profiles_username_unique
on public.profiles (lower(username))
where username is not null;

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;
