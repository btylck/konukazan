alter table public.profiles
  add column if not exists plan text not null default 'free',
  add column if not exists is_plus boolean not null default false,
  add column if not exists plus_started_at timestamptz,
  add column if not exists plus_expires_at timestamptz,
  add column if not exists plus_source text,
  add column if not exists daily_test_limit integer default 3,
  add column if not exists used_daily_tests integer not null default 0,
  add column if not exists last_limit_reset_at date,
  add column if not exists plus_badges text[] not null default '{}'::text[];

alter table public.profiles
  drop constraint if exists profiles_plan_check;

alter table public.profiles
  add constraint profiles_plan_check check (plan in ('free', 'plus'));

update public.profiles
set
  plan = case when coalesce(is_plus, false) then 'plus' else coalesce(plan, 'free') end,
  is_plus = coalesce(is_plus, false),
  daily_test_limit = case when coalesce(is_plus, false) then null else coalesce(daily_test_limit, 3) end,
  used_daily_tests = coalesce(used_daily_tests, 0),
  plus_badges = coalesce(plus_badges, '{}'::text[])
where plan is null
   or is_plus is null
   or daily_test_limit is null
   or used_daily_tests is null
   or plus_badges is null;
