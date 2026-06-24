-- KonuKazan production-start Supabase schema
-- Run this file in Supabase SQL Editor after creating the project.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id uuid unique,
  username text unique,
  first_name text,
  last_name text,
  email text,
  display_name text,
  name text not null,
  role text not null default 'student' check (role in ('student', 'teacher', 'parent', 'institution', 'editor', 'admin')),
  grade text,
  goal text,
  provider text not null default 'email' check (provider in ('email', 'google', 'supabase')),
  avatar_url text,
  profile_completed boolean not null default false,
  streak_count integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date date,
  theme text not null default 'dark',
  bio text,
  profile_link text,
  xp integer not null default 0,
  coins integer not null default 0,
  hearts integer not null default 5,
  streak integer not null default 0,
  total_tests integer not null default 0,
  total_correct integer not null default 0,
  total_wrong integer not null default 0,
  best_lesson text,
  weak_topic text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists user_id uuid;
alter table public.profiles add column if not exists username text unique;
alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists streak_count integer not null default 0;
alter table public.profiles add column if not exists longest_streak integer not null default 0;
alter table public.profiles add column if not exists last_active_date date;
alter table public.profiles add column if not exists theme text not null default 'dark';
alter table public.profiles add column if not exists provider text not null default 'email';
alter table public.profiles add column if not exists profile_completed boolean not null default false;
alter table public.profiles add column if not exists xp integer not null default 0;
alter table public.profiles add column if not exists coins integer not null default 0;
alter table public.profiles add column if not exists hearts integer not null default 5;
alter table public.profiles add column if not exists streak integer not null default 0;
alter table public.profiles add column if not exists total_tests integer not null default 0;
alter table public.profiles add column if not exists total_correct integer not null default 0;
alter table public.profiles add column if not exists total_wrong integer not null default 0;
alter table public.profiles add column if not exists best_lesson text;
alter table public.profiles add column if not exists weak_topic text;

update public.profiles set user_id = id where user_id is null;
create unique index if not exists profiles_user_id_unique on public.profiles(user_id);
create unique index if not exists profiles_username_lower_unique on public.profiles(lower(username)) where username is not null;

create table if not exists public.daily_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null,
  created_at timestamptz not null default now(),
  unique (user_id, activity_date)
);

create table if not exists public.student_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  xp integer not null default 0,
  coins integer not null default 0,
  hearts integer not null default 5,
  streak integer not null default 0,
  solved_questions integer not null default 0,
  correct_answers integer not null default 0,
  completed_topics jsonb not null default '[]'::jsonb,
  completed_tasks jsonb not null default '[]'::jsonb,
  topic_mastery jsonb not null default '{}'::jsonb,
  review_queue jsonb not null default '[]'::jsonb,
  weekly_activity jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  grade text,
  topic_id text,
  total integer not null,
  correct integer not null,
  wrong integer not null,
  percent integer not null,
  xp integer not null default 0,
  coins integer not null default 0,
  question_ids jsonb not null default '[]'::jsonb,
  topic_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  grade text,
  lesson text,
  total integer not null,
  correct integer not null,
  wrong integer not null,
  blank integer not null,
  net numeric(6,2) not null,
  weak_topic text,
  weak_topic_id text,
  topic_scores jsonb not null default '{}'::jsonb,
  question_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.wrong_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null,
  grade text,
  lesson text,
  topic_id text,
  topic text,
  difficulty text,
  question_text text,
  selected_answer text,
  correct_answer text,
  explanation text,
  learning_outcome text,
  fixed boolean not null default false,
  created_at timestamptz not null default now(),
  fixed_at timestamptz
);

create table if not exists public.student_notes (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  lesson text,
  topic text,
  type text not null default 'summary',
  content text not null default '',
  tags jsonb not null default '[]'::jsonb,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teacher_verifications (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  school_name text,
  branch text,
  document_type text,
  document_note text,
  document_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewer_note text
);

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  grade text,
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 8)),
  created_at timestamptz not null default now()
);

create table if not exists public.classroom_students (
  classroom_id uuid references public.classrooms(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (classroom_id, student_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  classroom_id uuid references public.classrooms(id) on delete cascade,
  title text not null,
  lesson text,
  topic_id text,
  difficulty text,
  question_count integer not null default 10,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  assignment_id uuid references public.assignments(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  status text not null default 'assigned' check (status in ('assigned', 'started', 'completed')),
  score integer,
  completed_at timestamptz,
  primary key (assignment_id, student_id)
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('question', 'lesson', 'test', 'exam')),
  title text not null,
  lesson text,
  topic_id text,
  grade text,
  status text not null default 'draft' check (status in ('draft', 'review', 'approved', 'published', 'reported')),
  quality_score integer not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  user_email text,
  type text not null,
  message text not null,
  user_suggestion text,
  lesson text,
  topic text,
  question_id text,
  question_text text,
  correct_answer text,
  test_type text,
  page_url text,
  theme text,
  screen_width integer,
  screen_height integer,
  status text not null default 'new' check (status in ('new', 'reviewing', 'fixed', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.exams (
  id text primary key,
  title text not null,
  description text,
  type text not null default 'weekly_lgs',
  status text not null default 'draft',
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_verbal integer not null default 4500,
  duration_numeric integer not null default 4800,
  total_questions integer not null default 90,
  question_version text not null default 'lgs-weekly-v1',
  scoring_version text not null default 'kk-lgs-estimate-v1',
  question_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null references public.exams(id) on delete cascade,
  question_id text not null,
  lesson text not null,
  topic text,
  order_no integer not null,
  session_type text not null,
  unique(exam_id, question_id)
);

alter table public.exam_attempts add column if not exists exam_id text references public.exams(id) on delete cascade;
alter table public.exam_attempts add column if not exists status text not null default 'started';
alter table public.exam_attempts add column if not exists started_at timestamptz;
alter table public.exam_attempts add column if not exists submitted_at timestamptz;
alter table public.exam_attempts add column if not exists remaining_seconds integer;
alter table public.exam_attempts add column if not exists duration_used integer;
alter table public.exam_attempts add column if not exists session_type text not null default 'full';
alter table public.exam_attempts add column if not exists question_version text not null default 'lgs-weekly-v1';
alter table public.exam_attempts add column if not exists scoring_version text not null default 'kk-lgs-estimate-v1';
alter table public.exam_attempts add column if not exists score_estimated numeric;
alter table public.exam_attempts add column if not exists score_final numeric;
alter table public.exam_attempts add column if not exists rank_final integer;
alter table public.exam_attempts add column if not exists total_correct integer not null default 0;
alter table public.exam_attempts add column if not exists total_wrong integer not null default 0;
alter table public.exam_attempts add column if not exists total_blank integer not null default 0;
alter table public.exam_attempts add column if not exists total_net numeric not null default 0;

create table if not exists public.exam_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id text not null,
  selected_option text,
  is_correct boolean not null default false,
  is_blank boolean not null default false,
  time_spent integer,
  is_marked boolean not null default false,
  correct_option text,
  lesson text,
  topic text,
  question_text text,
  unique(attempt_id, question_id)
);

create table if not exists public.exam_results_by_lesson (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  lesson text not null,
  correct integer not null default 0,
  wrong integer not null default 0,
  blank integer not null default 0,
  net numeric not null default 0,
  success_rate integer not null default 0,
  unique(attempt_id, lesson)
);

create table if not exists public.exam_rankings (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null references public.exams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  final_score numeric not null default 0,
  total_net numeric not null default 0,
  duration_used integer not null default 0,
  rank integer not null,
  display_name text,
  username text,
  avatar_url text,
  created_at timestamptz not null default now(),
  unique(exam_id, user_id)
);

create table if not exists public.exam_feedback (
  id uuid primary key default gen_random_uuid(),
  exam_id text references public.exams(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  message text not null,
  type text not null default 'other',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.student_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.wrong_answers enable row level security;
alter table public.student_notes enable row level security;
alter table public.teacher_verifications enable row level security;
alter table public.classrooms enable row level security;
alter table public.classroom_students enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.content_items enable row level security;
alter table public.daily_activity enable row level security;
alter table public.feedback_reports enable row level security;
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_answers enable row level security;
alter table public.exam_results_by_lesson enable row level security;
alter table public.exam_rankings enable row level security;
alter table public.exam_feedback enable row level security;

create policy "profiles own read" on public.profiles for select using (auth.uid() = id);
create policy "profiles own upsert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles own update" on public.profiles for update using (auth.uid() = id);
create policy "daily activity own all" on public.daily_activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "progress own all" on public.student_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "quiz attempts own all" on public.quiz_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "exam attempts own all" on public.exam_attempts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "exams published read" on public.exams for select using (status in ('open', 'closed', 'published'));
create policy "exam questions read" on public.exam_questions for select using (
  exists (select 1 from public.exams e where e.id = exam_id and e.status in ('open', 'closed', 'published'))
);
create policy "exam answers own all" on public.exam_answers for all using (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.user_id = auth.uid())
) with check (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.user_id = auth.uid() and a.status <> 'submitted')
);
create policy "exam lesson results own read" on public.exam_results_by_lesson for select using (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.user_id = auth.uid())
);
create policy "exam rankings public read" on public.exam_rankings for select using (true);
create policy "exam feedback own insert" on public.exam_feedback for insert with check (user_id is null or auth.uid() = user_id);
create policy "wrong answers own all" on public.wrong_answers for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "student notes own all" on public.student_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "teacher verification own all" on public.teacher_verifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "teacher classrooms own all" on public.classrooms for all using (auth.uid() = teacher_id) with check (auth.uid() = teacher_id);
create policy "classroom students teacher read" on public.classroom_students for select using (
  exists (select 1 from public.classrooms c where c.id = classroom_id and c.teacher_id = auth.uid())
  or student_id = auth.uid()
);
create policy "assignments teacher all" on public.assignments for all using (auth.uid() = teacher_id) with check (auth.uid() = teacher_id);
create policy "submissions student read write" on public.assignment_submissions for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy "content public published read" on public.content_items for select using (status = 'published');
create policy "feedback insert own or anonymous" on public.feedback_reports for insert with check (user_id is null or auth.uid() = user_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles for each row execute function public.touch_updated_at();

drop trigger if exists content_touch_updated_at on public.content_items;
create trigger content_touch_updated_at before update on public.content_items for each row execute function public.touch_updated_at();

drop trigger if exists student_notes_touch_updated_at on public.student_notes;
create trigger student_notes_touch_updated_at before update on public.student_notes for each row execute function public.touch_updated_at();

create or replace function public.normalize_profile_username(p_value text)
returns text
language plpgsql
immutable
as $$
declare
  v text := lower(coalesce(p_value, ''));
begin
  v := translate(v, 'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU');
  v := regexp_replace(v, '[^a-z0-9_]', '', 'g');
  return v;
end;
$$;

create or replace function public.profile_username_has_blocked_word(p_username text)
returns boolean
language plpgsql
immutable
as $$
declare
  v text := regexp_replace(public.normalize_profile_username(p_username), '[_\.\-\s]+', '', 'g');
  blocked text[] := array[
    'amk','aq','orospu','sik','siker','sikis','sikik','yarrak','yarak','got','gavat',
    'pic','pezevenk','ibne','kahpe','oc','bok','salak','aptal','gerizekali','mal'
  ];
  item text;
begin
  foreach item in array blocked loop
    if position(item in v) > 0 then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

create or replace function public.validate_profile_username(p_username text, p_current_user uuid default auth.uid())
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := public.normalize_profile_username(p_username);
  v_taken boolean := false;
begin
  if v_username is null or length(v_username) = 0 then
    return jsonb_build_object('ok', false, 'reason', 'empty', 'message', 'Kullanıcı adı boş bırakılamaz.');
  end if;
  if length(v_username) < 3 then
    return jsonb_build_object('ok', false, 'reason', 'too_short', 'message', 'Kullanıcı adı en az 3 karakter olmalı.');
  end if;
  if length(v_username) > 10 then
    return jsonb_build_object('ok', false, 'reason', 'too_long', 'message', 'Kullanıcı adı en fazla 10 karakter olabilir.');
  end if;
  if v_username !~ '^[a-z0-9_]+$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_chars', 'message', 'Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir.');
  end if;
  if public.profile_username_has_blocked_word(v_username) then
    return jsonb_build_object('ok', false, 'reason', 'unsafe', 'message', 'Bu kullanıcı adı uygun değil.');
  end if;

  select exists (
    select 1 from public.profiles
    where lower(username) = lower(v_username)
      and (p_current_user is null or id <> p_current_user)
  ) into v_taken;

  if v_taken then
    return jsonb_build_object('ok', false, 'reason', 'taken', 'message', 'Bu kullanıcı adı zaten alınmış.');
  end if;

  return jsonb_build_object('ok', true, 'username', v_username);
end;
$$;

create or replace function public.suggest_profile_username(p_seed text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  base text := left(public.normalize_profile_username(coalesce(p_seed, 'ogrenci')), 10);
  candidate text;
  suffix integer := 0;
  validation jsonb;
begin
  if length(base) < 3 or public.profile_username_has_blocked_word(base) then
    base := 'ogrenci';
  end if;

  loop
    candidate := case
      when suffix = 0 then left(base, 10)
      else left(base, greatest(3, 10 - length(suffix::text))) || suffix::text
    end;
    validation := public.validate_profile_username(candidate, null);
    if (validation->>'ok')::boolean then
      return candidate;
    end if;
    suffix := suffix + 1;
    if suffix > 999 then
      return 'ogrenci' || floor(random() * 999)::int;
    end if;
  end loop;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_provider text := coalesce(new.raw_app_meta_data->>'provider', 'email');
  v_display_name text := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'KonuKazan Öğrencisi');
begin
  insert into public.profiles (
    id,
    user_id,
    email,
    username,
    first_name,
    last_name,
    display_name,
    name,
    role,
    grade,
    goal,
    provider,
    avatar_url,
    streak_count,
    longest_streak,
    last_active_date,
    theme
  )
  values (
    new.id,
    new.id,
    new.email,
    public.suggest_profile_username(coalesce(new.raw_user_meta_data->>'username', v_display_name, split_part(new.email, '@', 1), 'ogrenci')),
    nullif(left(coalesce(new.raw_user_meta_data->>'firstName', new.raw_user_meta_data->>'first_name', split_part(v_display_name, ' ', 1), ''), 30), ''),
    nullif(left(coalesce(new.raw_user_meta_data->>'lastName', new.raw_user_meta_data->>'last_name', regexp_replace(v_display_name, '^\S+\s*', ''), ''), 30), ''),
    v_display_name,
    v_display_name,
    coalesce(new.raw_user_meta_data->>'role', 'student'),
    new.raw_user_meta_data->>'grade',
    new.raw_user_meta_data->>'goal',
    case when v_provider = 'google' then 'google' else 'email' end,
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '/images/konukazan-profile.png'),
    1,
    1,
    current_date,
    'dark'
  )
  on conflict (id) do nothing;

  insert into public.daily_activity (user_id, activity_date)
  values (new.id, current_date)
  on conflict (user_id, activity_date) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_create_profile on auth.users;
create trigger on_auth_user_created_create_profile
after insert on auth.users
for each row execute function public.handle_new_auth_user();

grant execute on function public.validate_profile_username(text, uuid) to anon, authenticated;
grant execute on function public.suggest_profile_username(text) to anon, authenticated;

create or replace function public.handle_daily_activity(p_activity_date date default current_date)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_previous date;
  v_new_streak integer;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if not found then
    raise exception 'profile_not_found';
  end if;

  v_previous := v_profile.last_active_date;

  insert into public.daily_activity (user_id, activity_date)
  values (auth.uid(), p_activity_date)
  on conflict (user_id, activity_date) do nothing;

  if v_previous = p_activity_date then
    v_new_streak := v_profile.streak_count;
  elsif v_previous = p_activity_date - interval '1 day' then
    v_new_streak := greatest(1, v_profile.streak_count + 1);
  else
    v_new_streak := 1;
  end if;

  update public.profiles
  set
    streak_count = v_new_streak,
    longest_streak = greatest(coalesce(longest_streak, 0), v_new_streak),
    last_active_date = p_activity_date,
    streak = v_new_streak,
    updated_at = now()
  where id = auth.uid()
  returning * into v_profile;

  return v_profile;
end;
$$;

insert into storage.buckets (id, name, public)
values ('profile-photos', 'profile-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars public read" on storage.objects;
create policy "avatars public read" on storage.objects
for select using (bucket_id = 'avatars');

drop policy if exists "avatars own upload" on storage.objects;
create policy "avatars own upload" on storage.objects
for insert with check (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create table if not exists public.exams (
  id text primary key,
  title text not null,
  description text,
  type text not null default 'weekly_lgs',
  status text not null default 'draft',
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_verbal integer not null default 4500,
  duration_numeric integer not null default 4800,
  total_questions integer not null default 90,
  question_version text not null default 'lgs-weekly-v1',
  scoring_version text not null default 'kk-lgs-estimate-v1',
  question_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.exams add column if not exists question_version text not null default 'lgs-weekly-v1';
alter table public.exams add column if not exists scoring_version text not null default 'kk-lgs-estimate-v1';
alter table public.exams add column if not exists question_ids jsonb not null default '[]'::jsonb;

create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null references public.exams(id) on delete cascade,
  question_id text not null,
  lesson text not null,
  topic text,
  order_no integer not null,
  session_type text not null,
  unique(exam_id, question_id)
);

alter table public.exam_attempts add column if not exists exam_id text references public.exams(id) on delete cascade;
alter table public.exam_attempts add column if not exists status text not null default 'started';
alter table public.exam_attempts add column if not exists started_at timestamptz;
alter table public.exam_attempts add column if not exists submitted_at timestamptz;
alter table public.exam_attempts add column if not exists remaining_seconds integer;
alter table public.exam_attempts add column if not exists duration_used integer;
alter table public.exam_attempts add column if not exists session_type text not null default 'full';
alter table public.exam_attempts add column if not exists question_version text not null default 'lgs-weekly-v1';
alter table public.exam_attempts add column if not exists scoring_version text not null default 'kk-lgs-estimate-v1';
alter table public.exam_attempts add column if not exists score_estimated numeric;
alter table public.exam_attempts add column if not exists score_final numeric;
alter table public.exam_attempts add column if not exists rank_final integer;
alter table public.exam_attempts add column if not exists total_correct integer not null default 0;
alter table public.exam_attempts add column if not exists total_wrong integer not null default 0;
alter table public.exam_attempts add column if not exists total_blank integer not null default 0;
alter table public.exam_attempts add column if not exists total_net numeric not null default 0;
create unique index if not exists exam_attempts_exam_user_unique on public.exam_attempts(exam_id, user_id) where exam_id is not null;

create table if not exists public.exam_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id text not null,
  selected_option text,
  is_correct boolean not null default false,
  is_blank boolean not null default false,
  time_spent integer,
  is_marked boolean not null default false,
  unique(attempt_id, question_id)
);
alter table public.exam_answers add column if not exists correct_option text;
alter table public.exam_answers add column if not exists lesson text;
alter table public.exam_answers add column if not exists topic text;
alter table public.exam_answers add column if not exists question_text text;

create table if not exists public.exam_results_by_lesson (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  lesson text not null,
  correct integer not null default 0,
  wrong integer not null default 0,
  blank integer not null default 0,
  net numeric not null default 0,
  success_rate integer not null default 0,
  unique(attempt_id, lesson)
);

create table if not exists public.exam_rankings (
  id uuid primary key default gen_random_uuid(),
  exam_id text not null references public.exams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  final_score numeric not null default 0,
  total_net numeric not null default 0,
  duration_used integer not null default 0,
  rank integer not null,
  created_at timestamptz not null default now(),
  unique(exam_id, user_id)
);
alter table public.exam_rankings add column if not exists display_name text;
alter table public.exam_rankings add column if not exists username text;
alter table public.exam_rankings add column if not exists avatar_url text;

create table if not exists public.exam_feedback (
  id uuid primary key default gen_random_uuid(),
  exam_id text references public.exams(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  message text not null,
  type text not null default 'other',
  created_at timestamptz not null default now()
);

drop policy if exists "exam lesson results own insert" on public.exam_results_by_lesson;
create policy "exam lesson results own insert" on public.exam_results_by_lesson for insert with check (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.user_id = auth.uid() and a.status <> 'submitted')
);

drop policy if exists "exam lesson results own update" on public.exam_results_by_lesson;
create policy "exam lesson results own update" on public.exam_results_by_lesson for update using (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.user_id = auth.uid() and a.status <> 'submitted')
) with check (
  exists (select 1 from public.exam_attempts a where a.id = attempt_id and a.user_id = auth.uid() and a.status <> 'submitted')
);

drop policy if exists "exam rankings own upsert" on public.exam_rankings;
create policy "exam rankings own upsert" on public.exam_rankings for insert with check (auth.uid() = user_id);

drop policy if exists "exam rankings own update" on public.exam_rankings;
create policy "exam rankings own update" on public.exam_rankings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "weekly exams authenticated insert" on public.exams;
create policy "weekly exams authenticated insert" on public.exams for insert with check (type = 'weekly_lgs' and status in ('open', 'closed', 'published'));

create or replace function public.ensure_weekly_exam_record(
  p_exam_id text,
  p_title text,
  p_description text,
  p_status text,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_duration_verbal integer,
  p_duration_numeric integer,
  p_total_questions integer,
  p_question_version text,
  p_scoring_version text,
  p_question_ids jsonb
)
returns public.exams
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exam public.exams;
begin
  insert into public.exams (
    id,
    title,
    description,
    type,
    status,
    start_at,
    end_at,
    duration_verbal,
    duration_numeric,
    total_questions,
    question_version,
    scoring_version,
    question_ids
  )
  values (
    p_exam_id,
    p_title,
    p_description,
    'weekly_lgs',
    p_status,
    p_start_at,
    p_end_at,
    p_duration_verbal,
    p_duration_numeric,
    p_total_questions,
    p_question_version,
    p_scoring_version,
    coalesce(p_question_ids, '[]'::jsonb)
  )
  on conflict (id) do update
  set
    title = excluded.title,
    description = excluded.description,
    status = excluded.status,
    start_at = excluded.start_at,
    end_at = excluded.end_at,
    duration_verbal = excluded.duration_verbal,
    duration_numeric = excluded.duration_numeric,
    total_questions = excluded.total_questions,
    question_version = coalesce(public.exams.question_version, excluded.question_version),
    scoring_version = coalesce(public.exams.scoring_version, excluded.scoring_version),
    question_ids = case
      when jsonb_typeof(public.exams.question_ids) = 'array' and jsonb_array_length(public.exams.question_ids) > 0 then public.exams.question_ids
      else excluded.question_ids
    end
  returning * into v_exam;

  return v_exam;
end;
$$;

revoke all on function public.ensure_weekly_exam_record(text, text, text, text, timestamptz, timestamptz, integer, integer, integer, text, text, jsonb) from public;
grant execute on function public.ensure_weekly_exam_record(text, text, text, text, timestamptz, timestamptz, integer, integer, integer, text, text, jsonb) to authenticated;

create or replace function public.finalize_exam_rankings(p_exam_id text)
returns table (
  exam_id text,
  user_id uuid,
  attempt_id uuid,
  display_name text,
  username text,
  avatar_url text,
  final_score numeric,
  total_net numeric,
  duration_used integer,
  rank integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.exam_rankings er
  set
    final_score = coalesce(a.score_final, a.score_estimated, er.final_score, 0),
    total_net = coalesce(a.total_net, er.total_net, 0),
    duration_used = coalesce(a.duration_used, er.duration_used, 0)
  from public.exam_attempts a
  where er.attempt_id = a.id
    and er.exam_id = p_exam_id
    and a.status = 'submitted';

  with ranked as (
    select
      er.id,
      dense_rank() over (
        order by er.final_score desc, er.total_net desc, er.duration_used asc, er.created_at asc
      ) as next_rank
    from public.exam_rankings er
    join public.exam_attempts a on a.id = er.attempt_id
    where er.exam_id = p_exam_id
      and a.status = 'submitted'
  )
  update public.exam_rankings er
  set rank = ranked.next_rank
  from ranked
  where er.id = ranked.id;

  update public.exam_attempts a
  set rank_final = er.rank
  from public.exam_rankings er
  where er.attempt_id = a.id
    and er.exam_id = p_exam_id
    and a.status = 'submitted';

  return query
  select
    er.exam_id,
    er.user_id,
    er.attempt_id,
    er.display_name,
    er.username,
    er.avatar_url,
    er.final_score,
    er.total_net,
    er.duration_used,
    er.rank
  from public.exam_rankings er
  join public.exam_attempts a on a.id = er.attempt_id
  where er.exam_id = p_exam_id
    and a.status = 'submitted'
  order by er.rank asc, er.final_score desc, er.total_net desc, er.duration_used asc;
end;
$$;

revoke all on function public.finalize_exam_rankings(text) from public;
grant execute on function public.finalize_exam_rankings(text) to authenticated;

drop policy if exists "avatars own update" on storage.objects;
create policy "avatars own update" on storage.objects
for update using (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
) with check (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "avatars own delete" on storage.objects;
create policy "avatars own delete" on storage.objects
for delete using (
  bucket_id = 'avatars'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "profile photos public read" on storage.objects;
create policy "profile photos public read" on storage.objects
for select using (bucket_id = 'profile-photos');

drop policy if exists "profile photos own upload" on storage.objects;
create policy "profile photos own upload" on storage.objects
for insert with check (
  bucket_id = 'profile-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "profile photos own update" on storage.objects;
create policy "profile photos own update" on storage.objects
for update using (
  bucket_id = 'profile-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
) with check (
  bucket_id = 'profile-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "profile photos own delete" on storage.objects;
create policy "profile photos own delete" on storage.objects
for delete using (
  bucket_id = 'profile-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
);
