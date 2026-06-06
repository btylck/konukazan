alter table public.exams add column if not exists question_version text not null default 'lgs-weekly-v1';
alter table public.exams add column if not exists scoring_version text not null default 'kk-lgs-estimate-v1';
alter table public.exams add column if not exists question_ids jsonb not null default '[]'::jsonb;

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

alter table public.exam_answers add column if not exists correct_option text;
alter table public.exam_answers add column if not exists lesson text;
alter table public.exam_answers add column if not exists topic text;
alter table public.exam_answers add column if not exists question_text text;

alter table public.exam_rankings add column if not exists display_name text;
alter table public.exam_rankings add column if not exists username text;
alter table public.exam_rankings add column if not exists avatar_url text;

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
