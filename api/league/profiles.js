/* global process */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function json(res, status, body) {
  res.status(status).json(body);
}

async function supabase(path) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Supabase request failed");
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json(res, 200, { ok: false, users: [], reason: "missing_supabase_server_env" });
  }

  try {
    const limit = Math.min(Math.max(Number(req.query?.limit) || 50, 1), 100);
    const profiles = await supabase(`profiles?select=id,clerk_user_id,username,profile_link,display_name,name,full_name,avatar_url,xp,streak,streak_count,role,updated_at&order=xp.desc&limit=${limit}`) || [];
    const users = profiles
      .filter((profile) => profile.username || profile.display_name || profile.name)
      .map((profile) => ({
        id: profile.id,
        clerk_user_id: profile.clerk_user_id,
        username: profile.username || String(profile.profile_link || "").replace("@", ""),
        profile_link: profile.profile_link,
        display_name: profile.display_name || profile.name || profile.full_name || profile.username || "Kullanici",
        name: profile.name || profile.display_name || profile.full_name || profile.username || "Kullanici",
        full_name: profile.full_name || profile.display_name || profile.name || "",
        avatar_url: profile.avatar_url || "",
        xp: profile.xp || 0,
        streak: profile.streak || profile.streak_count || 0,
        streak_count: profile.streak_count || profile.streak || 0,
        role: profile.role || "student",
        updated_at: profile.updated_at,
      }));
    return json(res, 200, { ok: true, users });
  } catch (error) {
    return json(res, 500, { ok: false, users: [], error: error?.message || "league_profiles_failed" });
  }
}
