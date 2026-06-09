import { ensureRewards, ensureSeason, json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase } from "../../server/leagueShared.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const profile = await requestProfile(req);
    if (!profile?.id) return json(res, 401, { ok: false, error: "auth_required" });
    const season = await ensureSeason();
    const memberships = await supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&user_id=eq.${encodeURIComponent(profile.id)}&select=*&limit=1`);
    const membership = memberships?.[0];
    if (!membership?.rank) return json(res, 400, { ok: false, error: "rank_not_ready" });
    const rewards = await ensureRewards(season.id);
    const reward = rewards.find((item) => membership.rank >= item.rank_min && membership.rank <= item.rank_max);
    if (!reward) return json(res, 400, { ok: false, error: "reward_not_eligible" });

    const existing = await supabase(`league_reward_claims?season_id=eq.${encodeURIComponent(season.id)}&user_id=eq.${encodeURIComponent(profile.id)}&select=*&limit=1`).catch(() => []);
    if (existing?.[0]) return json(res, 200, { ok: true, alreadyClaimed: true, claim: existing[0] });

    const claim = await supabase("league_reward_claims", {
      method: "POST",
      prefer: "return=representation",
      body: {
        season_id: season.id,
        user_id: profile.id,
        reward_id: reward.id,
        coins_awarded: reward.coin_amount || 0,
      },
    });
    const nextCoins = Number(profile.coins || 0) + Number(reward.coin_amount || 0);
    await supabase(`profiles?id=eq.${encodeURIComponent(profile.id)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: {
        coins: nextCoins,
        updated_at: new Date().toISOString(),
      },
    });
    return json(res, 200, { ok: true, reward, claim: claim?.[0], coins: nextCoins });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "league_reward_failed" });
  }
}
