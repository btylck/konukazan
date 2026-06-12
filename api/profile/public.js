/* global process */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

function json(res, status, body) {
  res.status(status).json(body);
}

function cleanIdentifier(value) {
  return String(value || "").replace("@", "").trim();
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function primaryEmail(user) {
  const primaryId = user.primary_email_address_id;
  const email = user.email_addresses?.find((item) => item.id === primaryId) || user.email_addresses?.[0];
  return email?.email_address || "";
}

function cleanUsername(value, fallback = "ogrenci") {
  const normalized = String(value || fallback).replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24).toLowerCase();
  return normalized || fallback;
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

async function listClerkUsers(limit = 100) {
  if (!CLERK_SECRET_KEY) return [];
  const response = await fetch(`https://api.clerk.com/v1/users?limit=${Math.min(limit, 100)}&offset=0`, {
    headers: { Authorization: `Bearer ${CLERK_SECRET_KEY}` },
  });
  if (!response.ok) return [];
  const batch = await response.json();
  return Array.isArray(batch) ? batch : batch?.data || [];
}

function profileToPublic(profile, progress = {}) {
  const xp = Math.max(Number(profile.xp) || 0, Number(progress.xp) || 0);
  const streak = Math.max(Number(profile.streak || profile.streak_count) || 0, Number(progress.streak) || 0);
  const progressMastery = progress.topic_mastery && typeof progress.topic_mastery === "object" ? progress.topic_mastery : {};
  return {
    id: profile.id || profile.clerk_user_id || profile.username,
    clerk_user_id: profile.clerk_user_id || "",
    username: profile.username || String(profile.profile_link || "").replace("@", ""),
    profile_link: profile.profile_link || (profile.username ? `@${profile.username}` : ""),
    display_name: profile.display_name || profile.name || profile.full_name || profile.username || "Kullanici",
    name: profile.name || profile.display_name || profile.full_name || profile.username || "Kullanici",
    full_name: profile.full_name || profile.display_name || profile.name || "",
    avatar_url: profile.avatar_url || "",
    profileFrame: progressMastery.profileFrame || "",
    xp,
    streak,
    streak_count: streak,
    role: profile.role || "student",
    created_at: profile.created_at || null,
    updated_at: progress.updated_at || profile.updated_at || null,
    last_login_at: profile.last_login_at || null,
  };
}

async function progressForProfile(profile) {
  if (!profile?.id) return {};
  const rows = await supabase(`student_progress?user_id=eq.${encodeURIComponent(profile.id)}&select=user_id,xp,streak,topic_mastery,updated_at&limit=1`).catch(() => []);
  return rows?.[0] || {};
}

function clerkToPublic(user) {
  const email = primaryEmail(user).toLowerCase();
  const username = cleanUsername(user.username || email.split("@")[0] || user.first_name || "ogrenci");
  const firstName = user.first_name || "";
  const lastName = user.last_name || "";
  const fullName = user.full_name || `${firstName} ${lastName}`.trim() || username;
  return {
    id: user.id,
    clerk_user_id: user.id,
    username,
    profile_link: `@${username}`,
    display_name: fullName,
    name: fullName,
    full_name: fullName,
    avatar_url: user.image_url || "",
    xp: 0,
    streak: 0,
    streak_count: 0,
    role: "student",
    created_at: user.created_at ? new Date(user.created_at).toISOString() : null,
    updated_at: user.updated_at ? new Date(user.updated_at).toISOString() : null,
    last_login_at: user.last_sign_in_at ? new Date(user.last_sign_in_at).toISOString() : null,
  };
}

async function findSupabaseProfile(identifier) {
  const select = "id,clerk_user_id,username,profile_link,display_name,name,full_name,avatar_url,xp,streak,streak_count,role,created_at,updated_at,last_login_at";
  const exact = encodeURIComponent(identifier);
  const byUsername = await supabase(`profiles?or=(username.eq.${exact},profile_link.eq.%40${exact})&select=${select}&limit=1`).catch(() => []);
  if (byUsername?.[0]) return byUsername[0];
  if (String(identifier).startsWith("user_")) {
    const byClerk = await supabase(`profiles?clerk_user_id=eq.${exact}&select=${select}&limit=1`).catch(() => []);
    if (byClerk?.[0]) return byClerk[0];
  }
  if (isUuid(identifier)) {
    const byId = await supabase(`profiles?id=eq.${exact}&select=${select}&limit=1`).catch(() => []);
    if (byId?.[0]) return byId[0];
  }
  return null;
}

function matchesClerkUser(user, identifier) {
  const email = primaryEmail(user).toLowerCase();
  const username = cleanUsername(user.username || email.split("@")[0] || user.first_name || "ogrenci");
  return user.id === identifier || username === identifier || email.split("@")[0] === identifier;
}

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json(res, 200, { ok: false, profile: null, reason: "missing_supabase_server_env" });
  }

  try {
    const identifier = cleanIdentifier(req.query?.username || req.query?.id);
    if (!identifier) return json(res, 400, { ok: false, profile: null, error: "missing_identifier" });

    const profile = await findSupabaseProfile(identifier);
    if (profile) return json(res, 200, { ok: true, profile: profileToPublic(profile, await progressForProfile(profile)) });

    const clerkUser = (await listClerkUsers()).find((user) => matchesClerkUser(user, identifier));
    if (clerkUser) return json(res, 200, { ok: true, profile: clerkToPublic(clerkUser) });

    return json(res, 404, { ok: false, profile: null, error: "profile_not_found" });
  } catch (error) {
    return json(res, 500, { ok: false, profile: null, error: error?.message || "profile_fetch_failed" });
  }
}
