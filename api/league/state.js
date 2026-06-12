/* global Buffer, process */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function json(res, status, body) {
  res.status(status).json(body);
}

function bearerToken(req) {
  const match = String(req.headers.authorization || "").match(/^Bearer\s+(.+)$/i);
  return match?.[1] || "";
}

function decodeJwtPayload(token) {
  const [, payload] = String(token || "").split(".");
  if (!payload) return null;
  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="), "base64").toString("utf8"));
  } catch {
    return null;
  }
}

async function supabase(path, { method = "GET", body, prefer = "" } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    signal: controller.signal,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).finally(() => clearTimeout(timeout));
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(data?.message || data?.hint || text || "Supabase request failed");
  return data;
}

function currentSeason(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = start.getUTCDay();
  start.setUTCDate(start.getUTCDate() - ((day + 6) % 7));
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 7);
  const diffMs = Math.max(0, end.getTime() - date.getTime());
  return {
    id: `season-${start.toISOString().slice(0, 10)}`,
    name: `${start.toLocaleDateString("tr-TR", { day: "2-digit", month: "short", timeZone: "UTC" })} sezonu`,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    remaining: `${Math.floor(diffMs / 86400000)}g ${Math.floor((diffMs % 86400000) / 3600000)}s`,
  };
}

function tierForXp(xp = 0) {
  const value = Number(xp) || 0;
  if (value >= 2400) return "diamond";
  if (value >= 1200) return "gold";
  if (value >= 500) return "silver";
  return "bronze";
}

function tierLabel(tier = "bronze") {
  return { bronze: "Bronz Lig", silver: "Gümüş Lig", gold: "Altın Lig", diamond: "Elmas Lig" }[tier] || "Bronz Lig";
}

function profileToPlayer(profile, dailyRows = [], rivals = [], flags = [], membership = null, progress = null, stats = null) {
  const rows = dailyRows.filter((row) => row.user_id === profile.id);
  const progressMastery = progress?.topic_mastery && typeof progress.topic_mastery === "object" ? progress.topic_mastery : {};
  const profileXp = Math.max(Number(profile.xp) || 0, Number(progress?.xp) || 0, Number(stats?.total_xp) || 0);
  const weeklyXp = Math.max(rows.reduce((sum, row) => sum + (Number(row.xp) || 0), 0), Number(membership?.weekly_xp || 0), profileXp);
  const tier = membership?.league_tier || tierForXp(weeklyXp);
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: profile.id,
    clerk_user_id: profile.clerk_user_id || "",
    username: profile.username || String(profile.profile_link || "").replace("@", ""),
    profile_link: profile.profile_link || "",
    display_name: profile.display_name || profile.name || profile.full_name || profile.username || "Kullanıcı",
    name: profile.name || profile.display_name || profile.full_name || profile.username || "Kullanıcı",
    full_name: profile.full_name || profile.display_name || profile.name || "",
    avatar_url: profile.avatar_url || "",
    profileFrame: progressMastery.profileFrame || "",
    xp: weeklyXp,
    weeklyXp,
    todayXp: rows.find((row) => row.activity_date === today)?.xp || 0,
    dailyXp: rows.map((row) => ({ date: row.activity_date, xp: row.xp })),
    streak: profile.streak || profile.streak_count || 0,
    streak_count: profile.streak_count || profile.streak || 0,
    role: profile.role || "student",
    tier,
    tierLabel: tierLabel(tier),
    rank: membership?.rank || null,
    promoted: Boolean(membership?.promoted),
    demoted: Boolean(membership?.demoted),
    isRival: rivals.some((row) => row.rival_user_id === profile.id),
    suspicious: flags.some((row) => row.user_id === profile.id && !["resolved", "dismissed"].includes(row.status)),
    updated_at: progress?.updated_at || profile.updated_at,
    last_login_at: profile.last_login_at,
    created_at: profile.created_at,
  };
}

function progressForProfile(profile, progressByUser) {
  return progressByUser.get(profile.id) || progressByUser.get(profile.clerk_user_id) || null;
}

function statsForProfile(profile, statsByUser) {
  return statsByUser.get(profile.id) || statsByUser.get(profile.clerk_user_id) || null;
}

async function currentProfile(req) {
  const clerkUserId = decodeJwtPayload(bearerToken(req))?.sub || "";
  if (!clerkUserId) return null;
  const rows = await supabase(`profiles?clerk_user_id=eq.${encodeURIComponent(clerkUserId)}&select=id,clerk_user_id,email,username,role,xp,coins&limit=1`).catch(() => []);
  return rows?.[0] || null;
}

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const season = currentSeason();
    const profile = await currentProfile(req).catch(() => null);
    const profiles = await supabase("profiles?select=id,clerk_user_id,email,username,profile_link,display_name,name,full_name,avatar_url,xp,streak,streak_count,role,updated_at,last_login_at,created_at&limit=300");
    const progressRows = await supabase("student_progress?select=user_id,xp,streak,topic_mastery,updated_at&order=updated_at.desc&limit=1000").catch(() => []);
    const statsRows = await supabase("user_stats?select=profile_id,total_xp,coins,current_streak,updated_at&order=updated_at.desc&limit=1000").catch(() => []);
    const progressByUser = new Map();
    progressRows.forEach((row) => {
      if (!progressByUser.has(row.user_id)) progressByUser.set(row.user_id, row);
    });
    const statsByUser = new Map();
    statsRows.forEach((row) => {
      if (!statsByUser.has(row.profile_id)) statsByUser.set(row.profile_id, row);
    });

    let existingSeason = null;
    try {
      existingSeason = await supabase(`league_seasons?id=eq.${season.id}&select=*&limit=1`);
    } catch (error) {
      const users = profiles
        .map((profile) => {
          const progress = progressForProfile(profile, progressByUser);
          const stats = statsForProfile(profile, statsByUser);
          const xp = Math.max(Number(profile.xp || 0), Number(progress?.xp || 0), Number(stats?.total_xp || 0));
          return profileToPlayer(profile, [], [], [], { weekly_xp: xp, league_tier: tierForXp(xp) }, progress, stats);
        })
        .sort((a, b) => Number(b.weeklyXp || b.xp || 0) - Number(a.weeklyXp || a.xp || 0))
        .map((player, index) => ({ ...player, rank: index + 1, persistenceReady: false }));
      return json(res, 200, {
        ok: true,
        persistenceReady: false,
        reason: "league_tables_not_migrated",
        error: error?.message || "league_tables_not_ready",
        season,
        rewards: [],
        flags: [],
        rivals: [],
        users,
      });
    }
    if (!existingSeason?.[0]) {
      await supabase("league_seasons?on_conflict=id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: { id: season.id, name: season.name, tier: "bronze", starts_at: season.starts_at, ends_at: season.ends_at, status: "active", promotion_cutoff: 10 },
      });
    }

    const previousDaily = await supabase(`league_daily_xp?season_id=eq.${encodeURIComponent(season.id)}&select=*`).catch(() => []);
    const today = new Date().toISOString().slice(0, 10);
    const previousXpByUser = new Map();
    previousDaily.filter((row) => row.activity_date !== today).forEach((row) => previousXpByUser.set(row.user_id, (previousXpByUser.get(row.user_id) || 0) + (Number(row.xp) || 0)));

    await supabase("league_daily_xp?on_conflict=season_id,user_id,activity_date", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: profiles.map((item) => {
        const progressXp = Number(progressForProfile(item, progressByUser)?.xp || 0);
        const statsXp = Number(statsForProfile(item, statsByUser)?.total_xp || 0);
        const totalXp = Math.max(Number(item.xp || 0), progressXp, statsXp);
        return { season_id: season.id, user_id: item.id, activity_date: today, xp: Math.max(0, totalXp - (previousXpByUser.get(item.id) || 0)), source: "profile_snapshot", updated_at: new Date().toISOString() };
      }),
    }).catch(() => {});

    const dailyRows = await supabase(`league_daily_xp?season_id=eq.${encodeURIComponent(season.id)}&select=*&order=activity_date.asc`).catch(() => previousDaily);
    const weeklyByUser = new Map();
    dailyRows.forEach((row) => weeklyByUser.set(row.user_id, (weeklyByUser.get(row.user_id) || 0) + (Number(row.xp) || 0)));
    const memberRows = profiles.map((item) => {
      const progressXp = Number(progressForProfile(item, progressByUser)?.xp || 0);
      const statsXp = Number(statsForProfile(item, statsByUser)?.total_xp || 0);
      const xp = Math.max(weeklyByUser.get(item.id) || 0, Number(item.xp || 0), progressXp, statsXp);
      return { season_id: season.id, user_id: item.id, league_tier: tierForXp(xp), weekly_xp: xp, updated_at: new Date().toISOString() };
    });
    await supabase("league_memberships?on_conflict=season_id,user_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: memberRows }).catch(() => {});

    const memberships = (await supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&select=*`).catch(() => []))
      .sort((a, b) => Number(b.weekly_xp || 0) - Number(a.weekly_xp || 0))
      .map((item, index) => ({ ...item, rank: index + 1, promoted: index < 10 }));
    await supabase("league_memberships?on_conflict=season_id,user_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: memberships.map((item) => ({ season_id: item.season_id, user_id: item.user_id, league_tier: item.league_tier, weekly_xp: item.weekly_xp, rank: item.rank, promoted: item.promoted, demoted: item.demoted, updated_at: new Date().toISOString() })) }).catch(() => {});

    const rewards = await supabase(`league_rewards?season_id=eq.${encodeURIComponent(season.id)}&select=*&order=rank_min.asc`).catch(() => []);
    if (!rewards.length) {
      await supabase("league_rewards?on_conflict=season_id,rank_min,rank_max", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: [
        { season_id: season.id, rank_min: 1, rank_max: 1, coin_amount: 500, reward_label: "500 coin + Elmas çerçeve", frame_key: "diamond_weekly" },
      ] }).catch(() => {});
    }

    const [rivals, flags, rewardRows] = await Promise.all([
      profile ? supabase(`league_rivals?owner_user_id=eq.${encodeURIComponent(profile.id)}&select=*`).catch(() => []) : Promise.resolve([]),
      supabase(`league_flags?season_id=eq.${encodeURIComponent(season.id)}&select=*`).catch(() => []),
      supabase(`league_rewards?season_id=eq.${encodeURIComponent(season.id)}&select=*&order=rank_min.asc`).catch(() => rewards),
    ]);
    const membershipByUser = new Map(memberships.map((item) => [item.user_id, item]));
    const users = profiles
      .map((item) => profileToPlayer(item, dailyRows, rivals, flags, membershipByUser.get(item.id), progressForProfile(item, progressByUser), statsForProfile(item, statsByUser)))
      .sort((a, b) => Number(b.weeklyXp || b.xp || 0) - Number(a.weeklyXp || a.xp || 0))
      .map((item, index) => ({ ...item, rank: index + 1 }));
    const newFlags = users.filter((item) => (item.todayXp || 0) > 600 || (item.weeklyXp || 0) > 2500).map((item) => ({ season_id: season.id, user_id: item.id, reason: (item.todayXp || 0) > 600 ? "daily_xp_spike" : "weekly_xp_spike", severity: "medium", details: { todayXp: item.todayXp, weeklyXp: item.weeklyXp }, status: "open" }));
    if (newFlags.length) await supabase("league_flags?on_conflict=season_id,user_id,reason,status", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: newFlags }).catch(() => {});

    return json(res, 200, { ok: true, season, rewards: rewardRows.filter((reward) => Number(reward.rank_min) === 1 && Number(reward.rank_max) === 1), flags: [...flags, ...newFlags], rivals, users });
  } catch (error) {
    return json(res, 200, { ok: false, reason: "league_persistence_not_ready", error: error?.message || "league_state_failed" });
  }
}
