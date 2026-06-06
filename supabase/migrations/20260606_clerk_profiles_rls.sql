create extension if not exists "pgcrypto";

create or replace function public.current_clerk_user_id()
returns text
language sql
stable
as $$
  select case
    when nullif(auth.jwt()->>'sub', '') is not null
      and not ((auth.jwt()->>'sub') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
      then auth.jwt()->>'sub'
    else null
  end
$$;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  with token as (
    select nullif(auth.jwt()->>'sub', '') as sub
  )
  select case
    when token.sub ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      then token.sub::uuid
    else (
      select p.id
      from public.profiles p
      where p.clerk_user_id = token.sub
      limit 1
    )
  end
  from token
$$;

alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();
alter table public.profiles add column if not exists clerk_user_id text;
alter table public.profiles add column if not exists full_name text;
create unique index if not exists profiles_clerk_user_id_unique on public.profiles(clerk_user_id) where clerk_user_id is not null;

alter table public.profiles drop constraint if exists profiles_provider_check;
alter table public.profiles add constraint profiles_provider_check
  check (provider in ('email', 'google', 'supabase', 'clerk'));

update public.profiles
set full_name = coalesce(full_name, display_name, name)
where full_name is null;

drop policy if exists "profiles clerk own read" on public.profiles;
create policy "profiles clerk own read"
on public.profiles
for select
to authenticated
using (clerk_user_id = public.current_clerk_user_id());

drop policy if exists "profiles clerk own insert" on public.profiles;
create policy "profiles clerk own insert"
on public.profiles
for insert
to authenticated
with check (clerk_user_id = public.current_clerk_user_id());

drop policy if exists "profiles clerk own update" on public.profiles;
create policy "profiles clerk own update"
on public.profiles
for update
to authenticated
using (id = public.current_profile_id())
with check (id = public.current_profile_id());

drop policy if exists "daily activity clerk own all" on public.daily_activity;
create policy "daily activity clerk own all" on public.daily_activity for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "progress clerk own all" on public.student_progress;
create policy "progress clerk own all" on public.student_progress for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "quiz attempts clerk own all" on public.quiz_attempts;
create policy "quiz attempts clerk own all" on public.quiz_attempts for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "exam attempts clerk own all" on public.exam_attempts;
create policy "exam attempts clerk own all" on public.exam_attempts for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "wrong answers clerk own all" on public.wrong_answers;
create policy "wrong answers clerk own all" on public.wrong_answers for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "student notes clerk own all" on public.student_notes;
create policy "student notes clerk own all" on public.student_notes for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "teacher verification clerk own all" on public.teacher_verifications;
create policy "teacher verification clerk own all" on public.teacher_verifications for all to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "exam answers clerk own all" on public.exam_answers;
create policy "exam answers clerk own all" on public.exam_answers for all to authenticated
using (
  exists (
    select 1 from public.exam_attempts a
    where a.id = attempt_id and a.user_id = public.current_profile_id()
  )
)
with check (
  exists (
    select 1 from public.exam_attempts a
    where a.id = attempt_id and a.user_id = public.current_profile_id() and a.status <> 'submitted'
  )
);

drop policy if exists "exam lesson results clerk own all" on public.exam_results_by_lesson;
create policy "exam lesson results clerk own all" on public.exam_results_by_lesson for all to authenticated
using (
  exists (
    select 1 from public.exam_attempts a
    where a.id = attempt_id and a.user_id = public.current_profile_id()
  )
)
with check (
  exists (
    select 1 from public.exam_attempts a
    where a.id = attempt_id and a.user_id = public.current_profile_id() and a.status <> 'submitted'
  )
);

drop policy if exists "exam rankings clerk own upsert" on public.exam_rankings;
create policy "exam rankings clerk own upsert" on public.exam_rankings for insert to authenticated
with check (user_id = public.current_profile_id());

drop policy if exists "exam rankings clerk own update" on public.exam_rankings;
create policy "exam rankings clerk own update" on public.exam_rankings for update to authenticated
using (user_id = public.current_profile_id())
with check (user_id = public.current_profile_id());

drop policy if exists "exam feedback clerk own insert" on public.exam_feedback;
create policy "exam feedback clerk own insert" on public.exam_feedback for insert to authenticated
with check (user_id is null or user_id = public.current_profile_id());

drop policy if exists "feedback clerk insert own or anonymous" on public.feedback_reports;
create policy "feedback clerk insert own or anonymous" on public.feedback_reports for insert to authenticated
with check (user_id is null or user_id = public.current_profile_id());

create or replace function public.handle_daily_activity(p_activity_date date default current_date)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_profile_id uuid := public.current_profile_id();
  v_previous date;
  v_new_streak integer;
begin
  if v_profile_id is null then
    raise exception 'profile_not_found';
  end if;

  select * into v_profile from public.profiles where id = v_profile_id;
  if not found then
    raise exception 'profile_not_found';
  end if;

  v_previous := v_profile.last_active_date;

  insert into public.daily_activity (user_id, activity_date)
  values (v_profile_id, p_activity_date)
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
  where id = v_profile_id
  returning * into v_profile;

  return v_profile;
end;
$$;

drop policy if exists "avatars clerk own upload" on storage.objects;
create policy "avatars clerk own upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'avatars'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
);

drop policy if exists "avatars clerk own update" on storage.objects;
create policy "avatars clerk own update" on storage.objects for update to authenticated
using (
  bucket_id = 'avatars'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'avatars'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
);

drop policy if exists "avatars clerk own delete" on storage.objects;
create policy "avatars clerk own delete" on storage.objects for delete to authenticated
using (
  bucket_id = 'avatars'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
);

drop policy if exists "profile photos clerk own upload" on storage.objects;
create policy "profile photos clerk own upload" on storage.objects for insert to authenticated
with check (
  bucket_id = 'profile-photos'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
);

drop policy if exists "profile photos clerk own update" on storage.objects;
create policy "profile photos clerk own update" on storage.objects for update to authenticated
using (
  bucket_id = 'profile-photos'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'profile-photos'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
);

drop policy if exists "profile photos clerk own delete" on storage.objects;
create policy "profile photos clerk own delete" on storage.objects for delete to authenticated
using (
  bucket_id = 'profile-photos'
  and public.current_profile_id()::text = (storage.foldername(name))[1]
);

grant execute on function public.current_clerk_user_id() to authenticated;
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.handle_daily_activity(date) to authenticated;
