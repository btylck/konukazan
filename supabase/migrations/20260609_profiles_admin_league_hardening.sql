alter table public.profiles add column if not exists last_seen_at timestamptz;
alter table public.profiles add column if not exists auth_user_id uuid;

update public.profiles
set last_seen_at = coalesce(last_seen_at, last_login_at, updated_at)
where last_seen_at is null;

create or replace function public.is_konukazan_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with token as (
    select
      public.current_profile_id() as profile_id,
      public.current_clerk_user_id() as clerk_id,
      lower(coalesce(
        auth.jwt()->>'email',
        auth.jwt()->>'primary_email',
        auth.jwt()->'claims'->>'email',
        ''
      )) as jwt_email,
      lower(coalesce(
        auth.jwt()->>'username',
        auth.jwt()->'claims'->>'username',
        ''
      )) as jwt_username
  )
  select exists (
    select 1
    from public.profiles p, token t
    where p.role = 'admin'
      and (
        p.id = t.profile_id
        or p.clerk_user_id = t.clerk_id
        or lower(coalesce(p.email, '')) = t.jwt_email
        or lower(coalesce(p.username, '')) = t.jwt_username
      )
      and (
        lower(coalesce(p.email, '')) in ('btylck@gmail.com', 'tyclk@gmail.com')
        or lower(coalesce(p.username, '')) in ('btylck', 'tyclk')
        or lower(coalesce(p.profile_link, '')) in ('@btylck', '@tyclk')
      )
  )
$$;

create or replace function public.is_btylck_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_konukazan_admin()
$$;

create or replace view public.public_leaderboard_profiles
with (security_invoker = true)
as
select
  id,
  display_name,
  username,
  profile_link,
  avatar_url,
  coalesce(xp, 0) as xp,
  coalesce(streak, streak_count, 0) as streak,
  greatest(1, floor(coalesce(xp, 0) / 100) + 1)::integer as level,
  last_seen_at,
  updated_at,
  created_at
from public.profiles
where coalesce(username, '') <> '';

create or replace function public.get_admin_users()
returns table (
  id uuid,
  email text,
  display_name text,
  username text,
  role text,
  xp integer,
  coins integer,
  hearts integer,
  streak integer,
  last_seen_at timestamptz,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_konukazan_admin() then
    raise exception 'admin_required';
  end if;

  return query
  select
    p.id,
    p.email,
    coalesce(p.display_name, p.name, p.full_name, p.username, p.email) as display_name,
    p.username,
    p.role,
    coalesce(p.xp, 0) as xp,
    coalesce(p.coins, 0) as coins,
    coalesce(p.hearts, 0) as hearts,
    coalesce(p.streak, p.streak_count, 0) as streak,
    coalesce(p.last_seen_at, p.last_login_at, p.updated_at) as last_seen_at,
    p.created_at
  from public.profiles p
  order by coalesce(p.last_seen_at, p.last_login_at, p.updated_at, p.created_at) desc;
end;
$$;

create or replace function public.sync_clerk_profile(
  p_clerk_user_id text,
  p_email text default null,
  p_username_seed text default null,
  p_first_name text default null,
  p_last_name text default null,
  p_full_name text default null,
  p_avatar_url text default null,
  p_role text default 'student'
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claim_clerk_id text := public.current_clerk_user_id();
  v_profile public.profiles;
  v_username text;
  v_role text := case
    when lower(coalesce(p_email, '')) in ('btylck@gmail.com', 'tyclk@gmail.com') or lower(coalesce(p_username_seed, '')) in ('btylck', 'tyclk') then 'admin'
    when lower(coalesce(p_role, '')) in ('teacher', 'parent', 'institution', 'editor') then lower(p_role)
    else 'student'
  end;
  v_first_name text := nullif(trim(coalesce(p_first_name, '')), '');
  v_last_name text := nullif(trim(coalesce(p_last_name, '')), '');
  v_full_name text := nullif(trim(coalesce(p_full_name, '')), '');
begin
  if nullif(p_clerk_user_id, '') is null then
    raise exception 'clerk_user_id_required';
  end if;

  if v_claim_clerk_id is not null and v_claim_clerk_id <> p_clerk_user_id then
    raise exception 'clerk_user_mismatch';
  end if;

  select * into v_profile
  from public.profiles
  where clerk_user_id = p_clerk_user_id
     or (p_email is not null and lower(coalesce(email, '')) = lower(p_email))
  order by case when clerk_user_id = p_clerk_user_id then 0 else 1 end, created_at
  limit 1;

  if found then
    update public.profiles
    set
      clerk_user_id = coalesce(clerk_user_id, p_clerk_user_id),
      email = coalesce(nullif(p_email, ''), email),
      first_name = coalesce(v_first_name, first_name),
      last_name = coalesce(v_last_name, last_name),
      display_name = coalesce(v_full_name, display_name, name, username, email),
      name = coalesce(v_full_name, display_name, name, username, email, 'KonuKazan Ogrencisi'),
      full_name = coalesce(v_full_name, full_name, display_name, name),
      role = v_role,
      provider = 'clerk',
      avatar_url = coalesce(nullif(p_avatar_url, ''), avatar_url),
      last_login_at = now(),
      last_seen_at = now(),
      login_count = coalesce(login_count, 0) + 1,
      updated_at = now()
    where id = v_profile.id
    returning * into v_profile;
    return v_profile;
  end if;

  v_username := lower(regexp_replace(coalesce(nullif(p_username_seed, ''), split_part(coalesce(p_email, ''), '@', 1), 'ogrenci'), '[^a-zA-Z0-9_]', '', 'g'));
  if v_username = '' then
    v_username := 'ogrenci';
  end if;
  if lower(coalesce(p_email, '')) = 'btylck@gmail.com' then
    v_username := 'btylck';
  elsif lower(coalesce(p_email, '')) = 'tyclk@gmail.com' then
    v_username := 'tyclk';
  elsif exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := public.suggest_profile_username(v_username);
  end if;

  insert into public.profiles (
    clerk_user_id, email, username, profile_link, first_name, last_name,
    display_name, name, full_name, role, provider, avatar_url,
    profile_completed, theme, last_login_at, last_seen_at, login_count
  )
  values (
    p_clerk_user_id, nullif(p_email, ''), v_username, '@' || v_username,
    coalesce(v_first_name, 'Konu'), coalesce(v_last_name, 'Kazan'),
    coalesce(v_full_name, v_username), coalesce(v_full_name, v_username),
    coalesce(v_full_name, v_username), v_role, 'clerk', nullif(p_avatar_url, ''),
    false, 'dark', now(), now(), 1
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

grant select on public.public_leaderboard_profiles to authenticated;
grant execute on function public.is_konukazan_admin() to authenticated;
grant execute on function public.is_btylck_admin() to authenticated;
grant execute on function public.get_admin_users() to authenticated;
grant execute on function public.sync_clerk_profile(text, text, text, text, text, text, text, text) to authenticated;
