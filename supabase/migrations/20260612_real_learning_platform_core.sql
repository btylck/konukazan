alter table public.daily_activity add column if not exists solved_questions integer not null default 0;
alter table public.daily_activity add column if not exists earned_xp integer not null default 0;
alter table public.daily_activity add column if not exists completed_goal boolean not null default false;
alter table public.daily_activity add column if not exists updated_at timestamptz not null default now();

create table if not exists public.user_stats (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  total_xp integer not null default 0,
  coins integer not null default 0,
  daily_goal integer not null default 40,
  solved_today integer not null default 0,
  current_streak integer not null default 0,
  last_activity_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(profile_id)
);

create table if not exists public.test_results (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  subject text,
  topic text,
  topic_id text,
  grade text,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  total_questions integer not null default 0,
  score_percent integer not null default 0,
  earned_xp integer not null default 0,
  earned_coins integer not null default 0,
  question_ids jsonb not null default '[]'::jsonb,
  topic_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.subject_progress (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  last_topic text,
  last_topic_id text,
  completion_percent integer not null default 0,
  solved_count integer not null default 0,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(profile_id, subject)
);

create table if not exists public.weak_topics (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  topic text not null,
  topic_id text,
  success_percent integer not null default 0,
  wrong_count integer not null default 0,
  reason text,
  updated_at timestamptz not null default now(),
  unique(profile_id, subject, topic)
);

alter table public.wrong_answers add column if not exists test_result_id uuid references public.test_results(id) on delete set null;

create index if not exists user_stats_profile_idx on public.user_stats(profile_id);
create index if not exists test_results_profile_created_idx on public.test_results(profile_id, created_at desc);
create index if not exists subject_progress_profile_idx on public.subject_progress(profile_id, updated_at desc);
create index if not exists weak_topics_profile_idx on public.weak_topics(profile_id, success_percent asc, updated_at desc);

alter table public.user_stats enable row level security;
alter table public.test_results enable row level security;
alter table public.subject_progress enable row level security;
alter table public.weak_topics enable row level security;

drop policy if exists "user stats clerk own all" on public.user_stats;
create policy "user stats clerk own all" on public.user_stats for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

drop policy if exists "test results clerk own all" on public.test_results;
create policy "test results clerk own all" on public.test_results for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

drop policy if exists "subject progress clerk own all" on public.subject_progress;
create policy "subject progress clerk own all" on public.subject_progress for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

drop policy if exists "weak topics clerk own all" on public.weak_topics;
create policy "weak topics clerk own all" on public.weak_topics for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

grant select, insert, update on public.user_stats to authenticated;
grant select, insert, update on public.test_results to authenticated;
grant select, insert, update, delete on public.subject_progress to authenticated;
grant select, insert, update, delete on public.weak_topics to authenticated;

insert into public.user_stats (profile_id, total_xp, coins, daily_goal, solved_today, current_streak, last_activity_date, updated_at)
select
  p.id,
  coalesce(p.xp, 0),
  coalesce(p.coins, 0),
  40,
  0,
  coalesce(p.streak_count, p.streak, 0),
  p.last_active_date,
  now()
from public.profiles p
on conflict (profile_id) do update
set
  total_xp = greatest(public.user_stats.total_xp, excluded.total_xp),
  coins = greatest(public.user_stats.coins, excluded.coins),
  current_streak = greatest(public.user_stats.current_streak, excluded.current_streak),
  last_activity_date = coalesce(public.user_stats.last_activity_date, excluded.last_activity_date),
  updated_at = now();

create or replace function public.record_quiz_result(
  p_grade text,
  p_topic_id text,
  p_total integer,
  p_correct integer,
  p_wrong integer,
  p_percent integer,
  p_earned_xp integer,
  p_earned_coins integer,
  p_question_ids jsonb default '[]'::jsonb,
  p_topic_results jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid := public.current_profile_id();
  v_today date := current_date;
  v_daily_goal integer := 40;
  v_test_result public.test_results;
  v_topic jsonb;
  v_subject text;
  v_topic_name text;
  v_topic_id text;
  v_topic_total integer;
  v_topic_correct integer;
  v_topic_wrong integer;
  v_success integer;
  v_stats public.user_stats;
  v_season_start date := date_trunc('week', now())::date;
  v_season_id text := 'season-' || to_char(date_trunc('week', now())::date, 'YYYY-MM-DD');
begin
  if v_profile_id is null then
    raise exception 'profile_not_found';
  end if;

  insert into public.test_results (
    profile_id,
    subject,
    topic,
    topic_id,
    grade,
    correct_count,
    wrong_count,
    total_questions,
    score_percent,
    earned_xp,
    earned_coins,
    question_ids,
    topic_results
  )
  values (
    v_profile_id,
    coalesce(p_topic_results->0->>'lesson', 'LGS'),
    coalesce(p_topic_results->0->>'topic', p_topic_id, 'Hızlı test'),
    p_topic_id,
    p_grade,
    greatest(0, coalesce(p_correct, 0)),
    greatest(0, coalesce(p_wrong, 0)),
    greatest(0, coalesce(p_total, 0)),
    greatest(0, least(100, coalesce(p_percent, 0))),
    greatest(0, coalesce(p_earned_xp, 0)),
    greatest(0, coalesce(p_earned_coins, 0)),
    coalesce(p_question_ids, '[]'::jsonb),
    coalesce(p_topic_results, '[]'::jsonb)
  )
  returning * into v_test_result;

  insert into public.daily_activity (user_id, activity_date, solved_questions, earned_xp, completed_goal, updated_at)
  values (
    v_profile_id,
    v_today,
    greatest(0, coalesce(p_total, 0)),
    greatest(0, coalesce(p_earned_xp, 0)),
    greatest(0, coalesce(p_total, 0)) >= v_daily_goal,
    now()
  )
  on conflict (user_id, activity_date) do update
  set
    solved_questions = public.daily_activity.solved_questions + excluded.solved_questions,
    earned_xp = public.daily_activity.earned_xp + excluded.earned_xp,
    completed_goal = (public.daily_activity.solved_questions + excluded.solved_questions) >= v_daily_goal,
    updated_at = now();

  insert into public.user_stats (profile_id, total_xp, coins, daily_goal, solved_today, current_streak, last_activity_date, updated_at)
  values (
    v_profile_id,
    greatest(0, coalesce(p_earned_xp, 0)),
    greatest(0, coalesce(p_earned_coins, 0)),
    v_daily_goal,
    greatest(0, coalesce(p_total, 0)),
    1,
    v_today,
    now()
  )
  on conflict (profile_id) do update
  set
    total_xp = public.user_stats.total_xp + excluded.total_xp,
    coins = public.user_stats.coins + excluded.coins,
    daily_goal = greatest(public.user_stats.daily_goal, excluded.daily_goal),
    solved_today = case
      when public.user_stats.last_activity_date = v_today then public.user_stats.solved_today + excluded.solved_today
      else excluded.solved_today
    end,
    current_streak = case
      when public.user_stats.last_activity_date = v_today then greatest(public.user_stats.current_streak, 1)
      when public.user_stats.last_activity_date = v_today - 1 then public.user_stats.current_streak + 1
      else 1
    end,
    last_activity_date = v_today,
    updated_at = now()
  returning * into v_stats;

  update public.profiles
  set
    total_tests = coalesce(total_tests, 0) + 1,
    total_correct = coalesce(total_correct, 0) + greatest(0, coalesce(p_correct, 0)),
    total_wrong = coalesce(total_wrong, 0) + greatest(0, coalesce(p_wrong, 0)),
    streak = greatest(coalesce(streak, 0), coalesce(v_stats.current_streak, 1)),
    streak_count = greatest(coalesce(streak_count, 0), coalesce(v_stats.current_streak, 1)),
    last_active_date = v_today,
    updated_at = now()
  where id = v_profile_id;

  for v_topic in select * from jsonb_array_elements(coalesce(p_topic_results, '[]'::jsonb))
  loop
    v_subject := coalesce(v_topic->>'lesson', 'LGS');
    v_topic_name := coalesce(v_topic->>'topic', p_topic_id, 'Hızlı test');
    v_topic_id := coalesce(v_topic->>'topicId', p_topic_id, v_topic_name);
    v_topic_total := greatest(0, coalesce((v_topic->>'total')::integer, 0));
    v_topic_correct := greatest(0, coalesce((v_topic->>'correct')::integer, 0));
    v_topic_wrong := greatest(0, v_topic_total - v_topic_correct);
    v_success := case when v_topic_total > 0 then round((v_topic_correct::numeric / v_topic_total::numeric) * 100)::integer else 0 end;

    insert into public.subject_progress (profile_id, subject, last_topic, last_topic_id, completion_percent, solved_count, correct_count, wrong_count, updated_at)
    values (v_profile_id, v_subject, v_topic_name, v_topic_id, v_success, v_topic_total, v_topic_correct, v_topic_wrong, now())
    on conflict (profile_id, subject) do update
    set
      last_topic = excluded.last_topic,
      last_topic_id = excluded.last_topic_id,
      solved_count = public.subject_progress.solved_count + excluded.solved_count,
      correct_count = public.subject_progress.correct_count + excluded.correct_count,
      wrong_count = public.subject_progress.wrong_count + excluded.wrong_count,
      completion_percent = case
        when public.subject_progress.solved_count + excluded.solved_count > 0
          then round(((public.subject_progress.correct_count + excluded.correct_count)::numeric / (public.subject_progress.solved_count + excluded.solved_count)::numeric) * 100)::integer
        else excluded.completion_percent
      end,
      updated_at = now();

    if v_success < 80 then
      insert into public.weak_topics (profile_id, subject, topic, topic_id, success_percent, wrong_count, reason, updated_at)
      values (
        v_profile_id,
        v_subject,
        v_topic_name,
        v_topic_id,
        v_success,
        greatest(1, v_topic_wrong),
        'Son testte bu konuda başarı oranın %80 altında kaldı.',
        now()
      )
      on conflict (profile_id, subject, topic) do update
      set
        topic_id = excluded.topic_id,
        success_percent = excluded.success_percent,
        wrong_count = public.weak_topics.wrong_count + excluded.wrong_count,
        reason = excluded.reason,
        updated_at = now();
    else
      delete from public.weak_topics
      where profile_id = v_profile_id
        and subject = v_subject
        and topic = v_topic_name;
    end if;
  end loop;

  insert into public.league_seasons (id, name, tier, starts_at, ends_at, status, promotion_cutoff)
  values (
    v_season_id,
    to_char(v_season_start, 'DD Mon') || ' sezonu',
    'bronze',
    v_season_start::timestamptz,
    (v_season_start + 7)::timestamptz,
    'active',
    10
  )
  on conflict (id) do nothing;

  insert into public.league_daily_xp (season_id, user_id, activity_date, xp, source, updated_at)
  values (v_season_id, v_profile_id, v_today, greatest(0, coalesce(p_earned_xp, 0)), 'quiz_result', now())
  on conflict (season_id, user_id, activity_date) do update
  set
    xp = public.league_daily_xp.xp + excluded.xp,
    source = 'quiz_result',
    updated_at = now();

  insert into public.league_memberships (season_id, user_id, league_tier, weekly_xp, updated_at)
  values (v_season_id, v_profile_id, 'bronze', greatest(0, coalesce(p_earned_xp, 0)), now())
  on conflict (season_id, user_id) do update
  set
    weekly_xp = public.league_memberships.weekly_xp + excluded.weekly_xp,
    updated_at = now();

  return jsonb_build_object(
    'ok', true,
    'testResultId', v_test_result.id,
    'profileId', v_profile_id,
    'totalXp', v_stats.total_xp,
    'coins', v_stats.coins,
    'solvedToday', v_stats.solved_today,
    'currentStreak', v_stats.current_streak
  );
end;
$$;

grant execute on function public.record_quiz_result(text, text, integer, integer, integer, integer, integer, integer, jsonb, jsonb) to authenticated;
