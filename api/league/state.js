import { currentSeason, json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase, tierForXp, tierLabel } from "../../server/leagueShared.js";

function num(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function byKey(rows, key) {
  const map = new Map();
  rows.forEach((row) => {
    const value = row?.[key];
    if (value && !map.has(value)) map.set(value, row);
  });
  return map;
}

function sumByUser(rows, valueKey = "xp") {
  const map = new Map();
  rows.forEach((row) => {
    if (!row?.user_id) return;
    map.set(row.user_id, (map.get(row.user_id) || 0) + num(row[valueKey]));
  });
  return map;
}

function displayName(profile) {
  return profile.display_name || profile.name || profile.full_name || profile.username || profile.email?.split("@")[0] || "KonuKazan öğrencisi";
}

function profileUsername(profile) {
  return String(profile.username || profile.profile_link || profile.email?.split("@")[0] || "ogrenci").replace("@", "");
}

function profileTotalXp(profile, progress, stats, membership, weeklySum) {
  return Math.max(
    num(profile.xp),
    num(progress?.xp),
    num(stats?.total_xp),
    num(membership?.weekly_xp),
    num(weeklySum),
  );
}

function toPlayer(profile, context) {
  const progress = context.progressByUser.get(profile.id) || {};
  const stats = context.statsByProfile.get(profile.id) || {};
  const membership = context.membershipByUser.get(profile.id) || {};
  const dailyRows = context.dailyRows.filter((row) => row.user_id === profile.id);
  const dailyTotal = dailyRows.reduce((sum, row) => sum + num(row.xp), 0);
  const xp = profileTotalXp(profile, progress, stats, membership, dailyTotal);
  const todayXp = num(dailyRows.find((row) => row.activity_date === context.today)?.xp);
  const tier = membership.league_tier || tierForXp(xp);
  const mastery = progress.topic_mastery && typeof progress.topic_mastery === "object" ? progress.topic_mastery : {};

  return {
    id: profile.id,
    clerk_user_id: profile.clerk_user_id || "",
    email: profile.email || "",
    username: profileUsername(profile),
    profile_link: profile.profile_link || `@${profileUsername(profile)}`,
    display_name: displayName(profile),
    name: displayName(profile),
    full_name: profile.full_name || displayName(profile),
    avatar_url: profile.avatar_url || "",
    profileFrame: mastery.profileFrame || "",
    xp,
    weeklyXp: xp,
    todayXp,
    dailyXp: dailyRows.map((row) => ({ date: row.activity_date, xp: num(row.xp) })),
    streak: Math.max(num(profile.streak), num(profile.streak_count), num(progress.streak), num(stats.current_streak)),
    streak_count: Math.max(num(profile.streak), num(profile.streak_count), num(progress.streak), num(stats.current_streak)),
    role: profile.role || "student",
    tier,
    tierLabel: tierLabel(tier),
    rank: membership.rank || null,
    promoted: Boolean(membership.promoted),
    demoted: Boolean(membership.demoted),
    isRival: context.rivals.some((row) => row.rival_user_id === profile.id),
    suspicious: context.flags.some((row) => row.user_id === profile.id && !["resolved", "dismissed"].includes(row.status)),
    updated_at: stats.updated_at || progress.updated_at || profile.updated_at,
    last_login_at: profile.last_login_at,
    created_at: profile.created_at,
  };
}

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env", users: [] });

  try {
    const limit = Math.min(Math.max(Number(req.query?.limit) || 100, 1), 300);
    const season = currentSeason();
    const today = new Date().toISOString().slice(0, 10);
    const currentUser = await requestProfile(req).catch(() => null);

    await supabase("league_seasons?on_conflict=id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        id: season.id,
        name: season.name,
        tier: "bronze",
        starts_at: season.starts_at,
        ends_at: season.ends_at,
        status: "active",
        promotion_cutoff: 10,
      },
    }).catch(() => {});

    const [profiles, progressRows, statsRows, dailyRows, membershipRows, rivals, flags, rewards] = await Promise.all([
      supabase(`profiles?select=id,clerk_user_id,email,username,profile_link,display_name,name,full_name,avatar_url,xp,coins,streak,streak_count,role,updated_at,last_login_at,created_at&limit=${limit}`).catch(() => []),
      supabase("student_progress?select=user_id,xp,coins,streak,topic_mastery,updated_at&limit=1000").catch(() => []),
      supabase("user_stats?select=profile_id,total_xp,coins,current_streak,updated_at&limit=1000").catch(() => []),
      supabase(`league_daily_xp?season_id=eq.${encodeURIComponent(season.id)}&select=user_id,activity_date,xp,source,updated_at&order=activity_date.asc`).catch(() => []),
      supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&select=*&limit=1000`).catch(() => []),
      currentUser?.id ? supabase(`league_rivals?owner_user_id=eq.${encodeURIComponent(currentUser.id)}&select=*`).catch(() => []) : Promise.resolve([]),
      supabase(`league_flags?season_id=eq.${encodeURIComponent(season.id)}&select=*`).catch(() => []),
      supabase(`league_rewards?season_id=eq.${encodeURIComponent(season.id)}&select=*&order=rank_min.asc`).catch(() => []),
    ]);

    const progressByUser = byKey(progressRows, "user_id");
    const statsByProfile = byKey(statsRows, "profile_id");
    const membershipByUser = byKey(membershipRows, "user_id");
    const weeklyByUser = sumByUser(dailyRows);

    const players = profiles
      .filter((profile) => profile.id && (profile.username || profile.email || profile.clerk_user_id))
      .map((profile) => toPlayer(profile, { progressByUser, statsByProfile, membershipByUser, dailyRows, rivals, flags, today }))
      .sort((a, b) => b.xp - a.xp || String(a.username).localeCompare(String(b.username), "tr"))
      .map((player, index) => ({ ...player, rank: index + 1, promoted: index < 10 }));

    const membershipPayload = players.map((player) => ({
      season_id: season.id,
      user_id: player.id,
      league_tier: tierForXp(player.xp),
      weekly_xp: Math.max(player.xp, weeklyByUser.get(player.id) || 0),
      rank: player.rank,
      promoted: player.rank <= 10,
      demoted: false,
      updated_at: new Date().toISOString(),
    }));

    if (membershipPayload.length) {
      await supabase("league_memberships?on_conflict=season_id,user_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: membershipPayload,
      }).catch(() => {});
    }

    let rewardRows = rewards;
    if (!rewardRows.length) {
      rewardRows = await supabase("league_rewards?on_conflict=season_id,rank_min,rank_max", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=representation",
        body: [{ season_id: season.id, rank_min: 1, rank_max: 1, coin_amount: 500, reward_label: "500 coin + Elmas çerçeve", frame_key: "diamond_weekly" }],
      }).catch(() => []);
    }

    return json(res, 200, {
      ok: true,
      season,
      users: players.slice(0, limit),
      rewards: rewardRows.filter((reward) => Number(reward.rank_min) === 1 && Number(reward.rank_max) === 1),
      rivals,
      flags,
    });
  } catch (error) {
    return json(res, 200, { ok: false, reason: "league_state_failed", error: error?.message || "league_state_failed", users: [] });
  }
}
