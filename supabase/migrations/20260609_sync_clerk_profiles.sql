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
    when lower(coalesce(p_email, '')) = 'btylck@gmail.com' or lower(coalesce(p_username_seed, '')) = 'btylck' then 'admin'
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
  order by
    case when clerk_user_id = p_clerk_user_id then 0 else 1 end,
    created_at
  limit 1;

  if found then
    update public.profiles
    set
      clerk_user_id = coalesce(clerk_user_id, p_clerk_user_id),
      email = coalesce(nullif(p_email, ''), email),
      first_name = coalesce(v_first_name, first_name),
      last_name = coalesce(v_last_name, last_name),
      display_name = coalesce(v_full_name, display_name, name, username, email),
      name = coalesce(v_full_name, display_name, name, username, email, 'KonuKazan Öğrencisi'),
      full_name = coalesce(v_full_name, full_name, display_name, name),
      role = v_role,
      provider = 'clerk',
      avatar_url = coalesce(nullif(p_avatar_url, ''), avatar_url),
      last_login_at = now(),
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
  elsif exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := public.suggest_profile_username(v_username);
  end if;

  insert into public.profiles (
    clerk_user_id,
    email,
    username,
    profile_link,
    first_name,
    last_name,
    display_name,
    name,
    full_name,
    role,
    provider,
    avatar_url,
    profile_completed,
    theme,
    last_login_at,
    login_count
  )
  values (
    p_clerk_user_id,
    nullif(p_email, ''),
    v_username,
    '@' || v_username,
    coalesce(v_first_name, 'Konu'),
    coalesce(v_last_name, 'Kazan'),
    coalesce(v_full_name, v_username),
    coalesce(v_full_name, v_username),
    coalesce(v_full_name, v_username),
    v_role,
    'clerk',
    nullif(p_avatar_url, ''),
    false,
    'dark',
    now(),
    1
  )
  returning * into v_profile;

  return v_profile;
end;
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
  where (p.clerk_user_id is not null or coalesce(p.email, '') <> '')
    and coalesce(p.username, '') <> ''
  order by coalesce(p.xp, 0) desc, p.updated_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
$$;

grant execute on function public.sync_clerk_profile(text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.league_profiles(integer) to authenticated;
