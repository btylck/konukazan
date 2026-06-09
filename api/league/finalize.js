import { ensureSeason, json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase } from "../../server/leagueShared.js";

function isAdminProfile(profile = {}) {
  const email = String(profile.email || "").toLowerCase();
  const username = String(profile.username || "").toLowerCase();
  return profile.role === "admin" && (email === "btylck@gmail.com" || email === "tyclk@gmail.com" || username === "btylck" || username === "tyclk");
}

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const profile = await requestProfile(req);
    if (!isAdminProfile(profile)) return json(res, 403, { ok: false, error: "admin_required" });
    const season = await ensureSeason();
    const memberships = await supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&select=*&order=weekly_xp.desc`);
    const ranked = memberships.map((membership, index) => ({
      ...membership,
      rank: index + 1,
      promoted: index < Number(season.promotion_cutoff || 10),
      demoted: Number(season.demotion_cutoff || 0) > 0 && index >= memberships.length - Number(season.demotion_cutoff || 0),
      finalized_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));
    if (ranked.length) {
      await supabase("league_memberships?on_conflict=season_id,user_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: ranked.map((membership) => ({
          season_id: membership.season_id,
          user_id: membership.user_id,
          league_tier: membership.league_tier,
          weekly_xp: membership.weekly_xp,
          rank: membership.rank,
          promoted: membership.promoted,
          demoted: membership.demoted,
          finalized_at: membership.finalized_at,
          updated_at: membership.updated_at,
        })),
      });
    }
    await supabase(`league_seasons?id=eq.${encodeURIComponent(season.id)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: {
        status: "finalized",
        updated_at: new Date().toISOString(),
      },
    });
    return json(res, 200, { ok: true, seasonId: season.id, finalized: ranked.length, promoted: ranked.filter((item) => item.promoted).length, demoted: ranked.filter((item) => item.demoted).length });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "league_finalize_failed" });
  }
}
