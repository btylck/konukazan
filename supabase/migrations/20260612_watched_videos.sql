create table if not exists public.watched_videos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  video_id text not null,
  subject text,
  topic text,
  watched_at timestamptz not null default now(),
  unique(profile_id, video_id)
);

create index if not exists watched_videos_profile_watched_idx on public.watched_videos(profile_id, watched_at desc);

alter table public.watched_videos enable row level security;

drop policy if exists "watched videos clerk own all" on public.watched_videos;
create policy "watched videos clerk own all" on public.watched_videos for all to authenticated
using (profile_id = public.current_profile_id())
with check (profile_id = public.current_profile_id());

grant select, insert, update on public.watched_videos to authenticated;
