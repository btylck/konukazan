import { ensureRewards, ensureSeason, json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase, tierForXp, tierLabel } from "../../server/leagueShared.js";

function profileToPlayer(profile, membership, dailyRows, rivalIds, flags) {
  const dailyXp = dailyRows.filter((row) => row.user_id === profile.id);
  const weeklyXp = dailyXp.reduce((sum, row) => sum + (Number(row.xp) || 0), 0) || Number(membership?.weekly_xp || profile.xp || 0);
  const tier = membership?.league_tier || tierForXp(weeklyXp);
  return {
    id: profile.id,
    clerk_user_id: profile.clerk_user_id || "",
    username: profile.username || String(profile.profile_link || "").replace("@", ""),
    profile_link: profile.profile_link || (profile.username ? `@${profile.username}` : ""),
    display_name: profile.display_name || profile.name || profile.full_name || profile.username || "Kullanıcı",
    name: profile.name || profile.display_name || profile.full_name || profile.username || "Kullanıcı",
    full_name: profile.full_name || profile.display_name || profile.name || "",
    avatar_url: profile.avatar_url || "",
    xp: weeklyXp,
    weeklyXp,
    todayXp: dailyXp.find((row) => row.activity_date === new Date().toISOString().slice(0, 10))?.xp || 0,
    dailyXp: dailyXp.map((row) => ({ date: row.activity_date, xp: row.xp })),
    streak: profile.streak || profile.streak_count || 0,
    streak_count: profile.streak_count || profile.streak || 0,
    role: profile.role || "student",
    tier,
    tierLabel: tierLabel(tier),
    rank: membership?.rank || null,
    promoted: Boolean(membership?.promoted),
    demoted: Boolean(membership?.demoted),
    isRival: rivalIds.includes(profile.id),
    suspicious: flags.some((flag) => flag.user_id === profile.id && flag.status !== "resolved" && flag.status !== "dismissed"),
    updated_at: profile.updated_at,
    last_login_at: profile.last_login_at,
    created_at: profile.created_at,
  };
}

function detectFlags(seasonId, players) {
  return players
    .filter((player) => (Number(player.todayXp) || 0) > 600 || (Number(player.weeklyXp) || 0) > 2500)
    .map((player) => ({
      season_id: seasonId,
      user_id: player.id,
      reason: (Number(player.todayXp) || 0) > 600 ? "daily_xp_spike" : "weekly_xp_spike",
      severity: (Number(player.todayXp) || 0) > 1200 || (Number(player.weeklyXp) || 0) > 5000 ? "high" : "medium",
      details: { todayXp: player.todayXp || 0, weeklyXp: player.weeklyXp || 0 },
      status: "open",
    }));
}

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const currentProfile = await requestProfile(req).catch(() => null);
    const season = await ensureSeason();
    const rewards = await ensureRewards(season.id);
    const profiles = await supabase("profiles?select=id,clerk_user_id,email,username,profile_link,display_name,name,full_name,avatar_url,xp,streak,streak_count,role,updated_at,last_login_at,created_at&order=xp.desc&limit=300");
    const today = new Date().toISOString().slice(0, 10);

    const existingDailyRows = await supabase(`league_daily_xp?season_id=eq.${encodeURIComponent(season.id)}&select=*`).catch(() => []);
    const previousXpByUser = new Map();
    existingDailyRows
      .filter((row) => row.activity_date !== today)
      .forEach((row) => previousXpByUser.set(row.user_id, (previousXpByUser.get(row.user_id) || 0) + (Number(row.xp) || 0)));

    const memberRows = profiles.map((profile) => ({
      season_id: season.id,
      user_id: profile.id,
      league_tier: tierForXp(profile.xp || 0),
      weekly_xp: Number(profile.xp || 0),
      updated_at: new Date().toISOString(),
    }));
    await supabase("league_memberships?on_conflict=season_id,user_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: memberRows,
    }).catch(() => {});

    await supabase("league_daily_xp?on_conflict=season_id,user_id,activity_date", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: profiles.map((profile) => ({
        season_id: season.id,
        user_id: profile.id,
        activity_date: today,
        xp: Math.max(0, Number(profile.xp || 0) - (previousXpByUser.get(profile.id) || 0)),
        source: "profile_snapshot",
        updated_at: new Date().toISOString(),
      })),
    }).catch(() => {});

    let memberships = await supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&select=*`);
    memberships = memberships
      .sort((a, b) => Number(b.weekly_xp || 0) - Number(a.weekly_xp || 0) || String(a.created_at || "").localeCompare(String(b.created_at || "")))
      .map((membership, index) => ({
        ...membership,
        rank: index + 1,
        promoted: index < Number(season.promotion_cutoff || 10),
      }));
    await supabase("league_memberships?on_conflict=season_id,user_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: memberships.map((membership) => ({
        season_id: season.id,
        user_id: membership.user_id,
        league_tier: membership.league_tier,
        weekly_xp: membership.weekly_xp,
        rank: membership.rank,
        promoted: membership.promoted,
        demoted: membership.demoted,
        updated_at: new Date().toISOString(),
      })),
    }).catch(() => {});

    const [dailyRows, rivals, flags, claims] = await Promise.all([
      supabase(`league_daily_xp?season_id=eq.${encodeURIComponent(season.id)}&select=*&order=activity_date.asc`).catch(() => []),
      currentProfile ? supabase(`league_rivals?owner_user_id=eq.${encodeURIComponent(currentProfile.id)}&select=*`).catch(() => []) : Promise.resolve([]),
      supabase(`league_flags?season_id=eq.${encodeURIComponent(season.id)}&select=*`).catch(() => []),
      currentProfile ? supabase(`league_reward_claims?season_id=eq.${encodeURIComponent(season.id)}&user_id=eq.${encodeURIComponent(currentProfile.id)}&select=*`).catch(() => []) : Promise.resolve([]),
    ]);
    const membershipByUser = new Map(memberships.map((item) => [item.user_id, item]));
    const rivalIds = rivals.map((item) => item.rival_user_id);
    let players = profiles.map((profile) => profileToPlayer(profile, membershipByUser.get(profile.id), dailyRows, rivalIds, flags));
    players = players.sort((a, b) => Number(a.rank || 9999) - Number(b.rank || 9999) || Number(b.weeklyXp || 0) - Number(a.weeklyXp || 0));

    const newFlags = detectFlags(season.id, players);
    if (newFlags.length) {
      await supabase("league_flags?on_conflict=season_id,user_id,reason,status", {
        method: "POST",
        prefer: "resolution=ignore-duplicates,return=minimal",
        body: newFlags,
      }).catch(() => {});
    }

    return json(res, 200, {
      ok: true,
      season,
      rewards,
      rewardClaim: claims?.[0] || null,
      flags: [...flags, ...newFlags],
      rivals,
      users: players,
    });
  } catch (error) {
    return json(res, 200, { ok: false, reason: "league_persistence_not_ready", error: error?.message || "league_state_failed" });
  }
}
