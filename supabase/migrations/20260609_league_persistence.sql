create table if not exists public.league_seasons (
  id text primary key,
  name text not null,
  tier text not null default 'bronze' check (tier in ('bronze', 'silver', 'gold', 'diamond')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'finalized', 'archived')),
  promotion_cutoff integer not null default 10,
  demotion_cutoff integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.league_memberships (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.league_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  league_tier text not null default 'bronze' check (league_tier in ('bronze', 'silver', 'gold', 'diamond')),
  weekly_xp integer not null default 0,
  rank integer,
  promoted boolean not null default false,
  demoted boolean not null default false,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(season_id, user_id)
);

create table if not exists public.league_daily_xp (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.league_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null,
  xp integer not null default 0,
  source text not null default 'profile_snapshot',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(season_id, user_id, activity_date)
);

create table if not exists public.league_rewards (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.league_seasons(id) on delete cascade,
  rank_min integer not null,
  rank_max integer not null,
  coin_amount integer not null default 0,
  reward_label text not null,
  frame_key text,
  created_at timestamptz not null default now(),
  unique(season_id, rank_min, rank_max)
);

create table if not exists public.league_reward_claims (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.league_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reward_id uuid references public.league_rewards(id) on delete set null,
  coins_awarded integer not null default 0,
  claimed_at timestamptz not null default now(),
  unique(season_id, user_id)
);

create table if not exists public.league_rivals (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  rival_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(owner_user_id, rival_user_id),
  check (owner_user_id <> rival_user_id)
);

create table if not exists public.league_flags (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.league_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  details jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique(season_id, user_id, reason, status)
);

create index if not exists league_memberships_rank_idx on public.league_memberships(season_id, rank);
create index if not exists league_daily_xp_user_date_idx on public.league_daily_xp(user_id, activity_date desc);
create index if not exists league_flags_status_idx on public.league_flags(status, created_at desc);

alter table public.league_seasons enable row level security;
alter table public.league_memberships enable row level security;
alter table public.league_daily_xp enable row level security;
alter table public.league_rewards enable row level security;
alter table public.league_reward_claims enable row level security;
alter table public.league_rivals enable row level security;
alter table public.league_flags enable row level security;

drop policy if exists "league seasons read active" on public.league_seasons;
create policy "league seasons read active" on public.league_seasons for select using (status in ('active', 'finalized'));

drop policy if exists "league memberships read" on public.league_memberships;
create policy "league memberships read" on public.league_memberships for select using (true);

drop policy if exists "league daily xp read" on public.league_daily_xp;
create policy "league daily xp read" on public.league_daily_xp for select using (true);

drop policy if exists "league rewards read" on public.league_rewards;
create policy "league rewards read" on public.league_rewards for select using (true);

drop policy if exists "league reward claims own read" on public.league_reward_claims;
create policy "league reward claims own read" on public.league_reward_claims for select using (auth.uid() = user_id or public.is_konukazan_admin());

drop policy if exists "league rivals own read" on public.league_rivals;
create policy "league rivals own read" on public.league_rivals for select using (auth.uid() = owner_user_id or public.is_konukazan_admin());

drop policy if exists "league flags admin read" on public.league_flags;
create policy "league flags admin read" on public.league_flags for select using (public.is_konukazan_admin());

grant select on public.league_seasons to authenticated;
grant select on public.league_memberships to authenticated;
grant select on public.league_daily_xp to authenticated;
grant select on public.league_rewards to authenticated;
grant select on public.league_reward_claims to authenticated;
grant select on public.league_rivals to authenticated;
grant select on public.league_flags to authenticated;
