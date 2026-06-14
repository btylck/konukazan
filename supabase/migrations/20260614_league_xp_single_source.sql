create or replace function public.konukazan_profile_total_xp(p_profile_id uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select greatest(
    coalesce((select p.xp from public.profiles p where p.id = p_profile_id), 0),
    coalesce((select sp.xp from public.student_progress sp where sp.user_id = p_profile_id), 0),
    coalesce((select us.total_xp from public.user_stats us where us.profile_id = p_profile_id), 0),
    coalesce((select sum(qa.xp)::integer from public.quiz_attempts qa where qa.user_id = p_profile_id), 0),
    coalesce((select sum(tr.earned_xp)::integer from public.test_results tr where tr.profile_id = p_profile_id), 0),
    coalesce((select sum(da.earned_xp)::integer from public.daily_activity da where da.user_id = p_profile_id), 0),
    coalesce((select max(lm.weekly_xp) from public.league_memberships lm where lm.user_id = p_profile_id), 0)
  )::integer
$$;

grant execute on function public.konukazan_profile_total_xp(uuid) to authenticated;

create or replace function public.sync_profile_xp_from_user_stats()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total_xp integer := greatest(
    coalesce(new.total_xp, 0),
    coalesce((select xp from public.profiles where id = new.profile_id), 0),
    coalesce((select xp from public.student_progress where user_id = new.profile_id), 0)
  );
begin
  new.total_xp := v_total_xp;

  update public.profiles
  set
    xp = greatest(coalesce(xp, 0), v_total_xp),
    coins = greatest(coalesce(coins, 0), coalesce(new.coins, 0)),
    streak = greatest(coalesce(streak, 0), coalesce(new.current_streak, 0)),
    streak_count = greatest(coalesce(streak_count, 0), coalesce(new.current_streak, 0)),
    last_active_date = coalesce(new.last_activity_date, last_active_date),
    updated_at = now()
  where id = new.profile_id;

  return new;
end;
$$;

drop trigger if exists user_stats_sync_profile_xp on public.user_stats;
create trigger user_stats_sync_profile_xp
before insert or update on public.user_stats
for each row execute function public.sync_profile_xp_from_user_stats();

with xp_source as (
  select
    p.id as profile_id,
    public.konukazan_profile_total_xp(p.id) as total_xp,
    greatest(coalesce(p.coins, 0), coalesce(sp.coins, 0), coalesce(us.coins, 0)) as coins,
    greatest(coalesce(p.streak, 0), coalesce(p.streak_count, 0), coalesce(sp.streak, 0), coalesce(us.current_streak, 0)) as streak
  from public.profiles p
  left join public.student_progress sp on sp.user_id = p.id
  left join public.user_stats us on us.profile_id = p.id
)
update public.profiles p
set
  xp = greatest(coalesce(p.xp, 0), x.total_xp),
  coins = greatest(coalesce(p.coins, 0), x.coins),
  streak = greatest(coalesce(p.streak, 0), x.streak),
  streak_count = greatest(coalesce(p.streak_count, 0), x.streak),
  updated_at = now()
from xp_source x
where p.id = x.profile_id;

insert into public.user_stats (profile_id, total_xp, coins, daily_goal, solved_today, current_streak, last_activity_date, updated_at)
select
  p.id,
  public.konukazan_profile_total_xp(p.id),
  coalesce(p.coins, 0),
  40,
  coalesce((select da.solved_questions from public.daily_activity da where da.user_id = p.id and da.activity_date = current_date limit 1), 0),
  greatest(coalesce(p.streak, 0), coalesce(p.streak_count, 0)),
  p.last_active_date,
  now()
from public.profiles p
on conflict (profile_id) do update
set
  total_xp = greatest(public.user_stats.total_xp, excluded.total_xp),
  coins = greatest(public.user_stats.coins, excluded.coins),
  solved_today = greatest(public.user_stats.solved_today, excluded.solved_today),
  current_streak = greatest(public.user_stats.current_streak, excluded.current_streak),
  last_activity_date = coalesce(public.user_stats.last_activity_date, excluded.last_activity_date),
  updated_at = now();

insert into public.student_progress (user_id, xp, coins, hearts, streak, solved_questions, correct_answers, updated_at)
select
  p.id,
  public.konukazan_profile_total_xp(p.id),
  coalesce(p.coins, 0),
  coalesce(p.hearts, 5),
  greatest(coalesce(p.streak, 0), coalesce(p.streak_count, 0)),
  coalesce((select sum(qa.total)::integer from public.quiz_attempts qa where qa.user_id = p.id), 0),
  coalesce((select sum(qa.correct)::integer from public.quiz_attempts qa where qa.user_id = p.id), 0),
  now()
from public.profiles p
on conflict (user_id) do update
set
  xp = greatest(public.student_progress.xp, excluded.xp),
  coins = greatest(public.student_progress.coins, excluded.coins),
  hearts = greatest(public.student_progress.hearts, excluded.hearts),
  streak = greatest(public.student_progress.streak, excluded.streak),
  solved_questions = greatest(public.student_progress.solved_questions, excluded.solved_questions),
  correct_answers = greatest(public.student_progress.correct_answers, excluded.correct_answers),
  updated_at = now();

insert into public.league_seasons (id, name, tier, starts_at, ends_at, status, promotion_cutoff)
values (
  'season-' || to_char(date_trunc('week', now())::date, 'YYYY-MM-DD'),
  to_char(date_trunc('week', now())::date, 'DD Mon') || ' sezonu',
  'bronze',
  date_trunc('week', now()),
  date_trunc('week', now()) + interval '7 days',
  'active',
  10
)
on conflict (id) do nothing;

insert into public.league_memberships (season_id, user_id, league_tier, weekly_xp, updated_at)
select
  'season-' || to_char(date_trunc('week', now())::date, 'YYYY-MM-DD'),
  p.id,
  case
    when public.konukazan_profile_total_xp(p.id) >= 2400 then 'diamond'
    when public.konukazan_profile_total_xp(p.id) >= 1200 then 'gold'
    when public.konukazan_profile_total_xp(p.id) >= 500 then 'silver'
    else 'bronze'
  end,
  public.konukazan_profile_total_xp(p.id),
  now()
from public.profiles p
where coalesce(p.username, '') <> ''
on conflict (season_id, user_id) do update
set
  league_tier = excluded.league_tier,
  weekly_xp = greatest(public.league_memberships.weekly_xp, excluded.weekly_xp),
  updated_at = now();

with ranked as (
  select
    id,
    row_number() over (partition by season_id order by weekly_xp desc, updated_at asc, user_id) as next_rank
  from public.league_memberships
  where season_id = 'season-' || to_char(date_trunc('week', now())::date, 'YYYY-MM-DD')
)
update public.league_memberships lm
set
  rank = ranked.next_rank,
  promoted = ranked.next_rank <= 10,
  updated_at = now()
from ranked
where lm.id = ranked.id;

drop view if exists public.public_leaderboard_profiles;
create view public.public_leaderboard_profiles
with (security_invoker = false)
as
select
  p.id,
  p.display_name,
  p.username,
  p.profile_link,
  p.avatar_url,
  public.konukazan_profile_total_xp(p.id) as xp,
  greatest(coalesce(p.streak, 0), coalesce(p.streak_count, 0), coalesce(us.current_streak, 0), coalesce(sp.streak, 0)) as streak,
  greatest(1, floor(public.konukazan_profile_total_xp(p.id) / 100) + 1)::integer as level,
  p.last_seen_at,
  greatest(p.updated_at, coalesce(us.updated_at, p.updated_at), coalesce(sp.updated_at, p.updated_at)) as updated_at,
  p.created_at
from public.profiles p
left join public.user_stats us on us.profile_id = p.id
left join public.student_progress sp on sp.user_id = p.id
where coalesce(p.username, '') <> '';

grant select on public.public_leaderboard_profiles to authenticated;

drop function if exists public.league_profiles(integer);
create function public.league_profiles(p_limit integer default 50)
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
  weekly_xp integer,
  today_xp integer,
  streak integer,
  streak_count integer,
  role text,
  rank integer,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with season as (
    select 'season-' || to_char(date_trunc('week', now())::date, 'YYYY-MM-DD') as id
  ),
  today as (
    select current_date as value
  ),
  rows as (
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
      public.konukazan_profile_total_xp(p.id) as xp,
      greatest(coalesce(lm.weekly_xp, 0), public.konukazan_profile_total_xp(p.id)) as weekly_xp,
      coalesce(ld.xp, 0) as today_xp,
      greatest(coalesce(p.streak, 0), coalesce(p.streak_count, 0), coalesce(us.current_streak, 0), coalesce(sp.streak, 0)) as streak,
      greatest(coalesce(p.streak_count, 0), coalesce(p.streak, 0), coalesce(us.current_streak, 0), coalesce(sp.streak, 0)) as streak_count,
      p.role,
      lm.rank,
      greatest(p.updated_at, coalesce(us.updated_at, p.updated_at), coalesce(sp.updated_at, p.updated_at), coalesce(lm.updated_at, p.updated_at)) as updated_at
    from public.profiles p
    left join public.user_stats us on us.profile_id = p.id
    left join public.student_progress sp on sp.user_id = p.id
    left join season s on true
    left join today t on true
    left join public.league_memberships lm on lm.user_id = p.id and lm.season_id = s.id
    left join public.league_daily_xp ld on ld.user_id = p.id and ld.season_id = s.id and ld.activity_date = t.value
    where (p.clerk_user_id is not null or coalesce(p.email, '') <> '')
      and coalesce(p.username, '') <> ''
  )
  select *
  from rows
  order by weekly_xp desc, updated_at asc, id
  limit least(greatest(coalesce(p_limit, 50), 1), 300)
$$;

grant execute on function public.league_profiles(integer) to authenticated;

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
    public.konukazan_profile_total_xp(p.id) as xp,
    greatest(coalesce(p.coins, 0), coalesce(us.coins, 0), coalesce(sp.coins, 0)) as coins,
    coalesce(p.hearts, sp.hearts, 5) as hearts,
    greatest(coalesce(p.streak, 0), coalesce(p.streak_count, 0), coalesce(us.current_streak, 0), coalesce(sp.streak, 0)) as streak,
    coalesce(p.last_seen_at, p.last_login_at, p.updated_at) as last_seen_at,
    p.created_at
  from public.profiles p
  left join public.user_stats us on us.profile_id = p.id
  left join public.student_progress sp on sp.user_id = p.id
  order by coalesce(p.last_seen_at, p.last_login_at, p.updated_at, p.created_at) desc;
end;
$$;

grant execute on function public.get_admin_users() to authenticated;
