import { json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase } from "../../server/leagueShared.js";

function bodyOf(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req, res) {
  if (!["POST", "DELETE"].includes(req.method)) return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const profile = await requestProfile(req);
    if (!profile?.id) return json(res, 401, { ok: false, error: "auth_required" });
    const rivalUserId = String(bodyOf(req).rivalUserId || "").trim();
    if (!rivalUserId || rivalUserId === profile.id) return json(res, 400, { ok: false, error: "invalid_rival" });

    if (req.method === "DELETE") {
      await supabase(`league_rivals?owner_user_id=eq.${encodeURIComponent(profile.id)}&rival_user_id=eq.${encodeURIComponent(rivalUserId)}`, { method: "DELETE" });
      return json(res, 200, { ok: true, removed: true });
    }

    const row = await supabase("league_rivals?on_conflict=owner_user_id,rival_user_id", {
      method: "POST",
      prefer: "resolution=ignore-duplicates,return=representation",
      body: {
        owner_user_id: profile.id,
        rival_user_id: rivalUserId,
      },
    });
    return json(res, 200, { ok: true, rival: row?.[0] || { owner_user_id: profile.id, rival_user_id: rivalUserId } });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "league_rival_failed" });
  }
}
