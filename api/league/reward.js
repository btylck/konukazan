import { currentSeason, json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase } from "../../server/leagueShared.js";

const DIAMOND_REWARD = {
  rank_min: 1,
  rank_max: 1,
  coin_amount: 500,
  reward_label: "500 coin + Elmas cerceve",
  frame_key: "diamond_weekly",
};

function rewardForRank(rank) {
  if (rank === 1) return DIAMOND_REWARD;
  return null;
}

function safeObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

async function progressRows() {
  return supabase("student_progress?select=user_id,xp,coins,streak,topic_mastery,updated_at&limit=1000").catch(() => []);
}

async function liveRankForProfile(profile) {
  const profiles = await supabase("profiles?select=id,clerk_user_id,username,xp,coins,updated_at&limit=300");
  const progress = await progressRows();
  const progressByUser = new Map(progress.map((row) => [row.user_id, row]));
  const stats = await supabase("user_stats?select=profile_id,total_xp,coins&limit=1000").catch(() => []);
  const statsByUser = new Map(stats.map((row) => [row.profile_id, row]));
  const board = profiles
    .map((item) => {
      const row = progressByUser.get(item.id) || {};
      const stat = statsByUser.get(item.id) || {};
      const xp = Math.max(Number(item.xp) || 0, Number(row.xp) || 0, Number(stat.total_xp) || 0);
      return { ...item, xp };
    })
    .sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0))
    .map((item, index) => ({ ...item, rank: index + 1 }));
  return board.find((item) => item.id === profile.id)?.rank || null;
}

async function membershipRank(profile, seasonId) {
  const rows = await supabase(`league_memberships?season_id=eq.${encodeURIComponent(seasonId)}&user_id=eq.${encodeURIComponent(profile.id)}&select=rank,weekly_xp&limit=1`).catch(() => []);
  return rows?.[0]?.rank || null;
}

async function awardFrameAndCoins(profile, reward, seasonId) {
  const progress = await supabase(`student_progress?user_id=eq.${encodeURIComponent(profile.id)}&select=user_id,xp,coins,streak,topic_mastery&limit=1`).catch(() => []);
  const currentProgress = progress?.[0] || {};
  const existingMastery = safeObject(currentProgress.topic_mastery);
  const alreadyApplied = existingMastery.leagueRewardSeason === seasonId;
  const topicMastery = {
    ...existingMastery,
    profileFrame: reward.frame_key === "diamond_weekly" ? "diamond" : existingMastery.profileFrame || "",
    leagueRewardFrame: reward.frame_key || "",
    leagueRewardSeason: seasonId,
    leagueRewardClaimedAt: new Date().toISOString(),
  };
  const nextCoins = Number(currentProgress.coins ?? profile.coins ?? 0) + (alreadyApplied ? 0 : Number(reward.coin_amount || 0));
  const progressBody = {
    user_id: profile.id,
    xp: Math.max(Number(currentProgress.xp) || 0, Number(profile.xp) || 0),
    coins: nextCoins,
    hearts: 5,
    streak: Math.max(Number(currentProgress.streak) || 0, 0),
    topic_mastery: topicMastery,
    updated_at: new Date().toISOString(),
  };
  await supabase("student_progress?on_conflict=user_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: progressBody,
  });
  await supabase(`profiles?id=eq.${encodeURIComponent(profile.id)}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: { coins: nextCoins, updated_at: new Date().toISOString() },
  }).catch(() => {});
  return { coins: nextCoins, profileFrame: topicMastery.profileFrame, alreadyApplied };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const profile = await requestProfile(req);
    if (!profile?.id) return json(res, 401, { ok: false, error: "auth_required" });
    const season = currentSeason();
    const rank = await membershipRank(profile, season.id).catch(() => null) || await liveRankForProfile(profile);
    if (!rank) return json(res, 400, { ok: false, error: "rank_not_ready" });

    const reward = rewardForRank(Number(rank));
    if (!reward) return json(res, 400, { ok: false, error: "reward_not_eligible", rank });

    const claimBody = {
      season_id: season.id,
      user_id: profile.id,
      coins_awarded: reward.coin_amount || 0,
    };
    const existing = await supabase(`league_reward_claims?season_id=eq.${encodeURIComponent(season.id)}&user_id=eq.${encodeURIComponent(profile.id)}&select=*&limit=1`).catch(() => []);
    if (existing?.[0]) {
      const applied = await awardFrameAndCoins(profile, { ...reward, coin_amount: 0 }, season.id);
      return json(res, 200, { ok: true, alreadyClaimed: true, rank, reward, claim: existing[0], ...applied });
    }

    const claim = await supabase("league_reward_claims", {
      method: "POST",
      prefer: "return=representation",
      body: claimBody,
    }).catch(() => null);
    const applied = await awardFrameAndCoins(profile, reward, season.id);
    return json(res, 200, { ok: true, alreadyClaimed: applied.alreadyApplied, rank, reward, claim: claim?.[0] || claimBody, ...applied });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "league_reward_failed" });
  }
}
