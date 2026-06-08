alter table public.profiles add column if not exists last_login_at timestamptz;
alter table public.profiles add column if not exists login_count integer not null default 0;

create unique index if not exists profiles_clerk_user_id_unique
  on public.profiles(clerk_user_id)
  where clerk_user_id is not null;

create unique index if not exists profiles_username_lower_unique
  on public.profiles(lower(username))
  where username is not null;

create unique index if not exists profiles_profile_link_lower_unique
  on public.profiles(lower(profile_link))
  where profile_link is not null;

create or replace function public.is_btylck_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = public.current_profile_id()
      and p.role = 'admin'
      and (
        lower(coalesce(p.email, '')) = 'btylck@gmail.com'
        or lower(coalesce(p.username, '')) = 'btylck'
        or lower(coalesce(p.profile_link, '')) = '@btylck'
      )
  )
$$;

create or replace function public.league_profiles(p_limit integer default 50)
returns table (
  id uuid,
  clerk_user_id text,
  email text,
  username text,
  profile_link text,
  display_name text,
  name text,
  full_name text,
  avatar_url text,
  xp integer,
  streak integer,
  streak_count integer,
  role text,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.clerk_user_id,
    p.email,
    p.username,
    p.profile_link,
    p.display_name,
    p.name,
    p.full_name,
    p.avatar_url,
    coalesce(p.xp, 0) as xp,
    coalesce(p.streak, 0) as streak,
    coalesce(p.streak_count, 0) as streak_count,
    p.role,
    p.updated_at
  from public.profiles p
  where p.clerk_user_id is not null
    and coalesce(p.username, '') <> ''
  order by coalesce(p.xp, 0) desc, p.updated_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
$$;

create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_payload jsonb;
begin
  if not public.is_btylck_admin() then
    raise exception 'admin_required';
  end if;

  select jsonb_build_object(
    'metrics', jsonb_build_object(
      'totalUsers', count(*),
      'completedProfiles', count(*) filter (where profile_completed),
      'googleUsers', count(*) filter (where lower(coalesce(email, '')) like '%@gmail.com%'),
      'admins', count(*) filter (where role = 'admin'),
      'weeklySolved', coalesce(sum(total_correct + total_wrong), 0)
    ),
    'users', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', u.id,
            'email', u.email,
            'username', u.username,
            'displayName', coalesce(u.display_name, u.name, u.full_name, u.username, u.email),
            'role', u.role,
            'provider', u.provider,
            'xp', coalesce(u.xp, 0),
            'streak', coalesce(u.streak, u.streak_count, 0),
            'profileCompleted', u.profile_completed,
            'lastLoginAt', u.last_login_at,
            'loginCount', coalesce(u.login_count, 0),
            'createdAt', u.created_at,
            'updatedAt', u.updated_at
          )
          order by coalesce(u.last_login_at, u.updated_at, u.created_at) desc
        )
        from (
          select *
          from public.profiles
          order by coalesce(last_login_at, updated_at, created_at) desc
          limit 50
        ) u
      ),
      '[]'::jsonb
    )
  )
  into v_payload
  from public.profiles;

  return coalesce(v_payload, jsonb_build_object(
    'metrics', jsonb_build_object('totalUsers', 0, 'completedProfiles', 0, 'googleUsers', 0, 'admins', 0, 'weeklySolved', 0),
    'users', '[]'::jsonb
  ));
end;
$$;

grant execute on function public.is_btylck_admin() to authenticated;
grant execute on function public.league_profiles(integer) to authenticated;
grant execute on function public.admin_overview() to authenticated;
