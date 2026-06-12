/* global process */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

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

function primaryEmail(user) {
  const primaryId = user.primary_email_address_id;
  const email = user.email_addresses?.find((item) => item.id === primaryId) || user.email_addresses?.[0];
  return email?.email_address || "";
}

function cleanUsername(value, fallback = "ogrenci") {
  const normalized = String(value || fallback).replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24).toLowerCase();
  return normalized || fallback;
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

function profileToPublic(profile, progress = {}, stats = {}) {
  const xp = Math.max(Number(profile.xp) || 0, Number(progress.xp) || 0, Number(stats.total_xp) || 0);
  const streak = Math.max(Number(profile.streak || profile.streak_count) || 0, Number(progress.streak) || 0, Number(stats.current_streak) || 0);
  const progressMastery = progress.topic_mastery && typeof progress.topic_mastery === "object" ? progress.topic_mastery : {};
  return {
    id: profile.id,
    clerk_user_id: profile.clerk_user_id,
    username: profile.username || String(profile.profile_link || "").replace("@", ""),
    profile_link: profile.profile_link,
    display_name: profile.display_name || profile.name || profile.full_name || profile.username || "Kullanici",
    name: profile.name || profile.display_name || profile.full_name || profile.username || "Kullanici",
    full_name: profile.full_name || profile.display_name || profile.name || "",
    avatar_url: profile.avatar_url || "",
    profileFrame: progressMastery.profileFrame || "",
    xp,
    weeklyXp: xp,
    streak,
    streak_count: streak,
    role: profile.role || "student",
    updated_at: progress.updated_at || profile.updated_at,
  };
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
    updated_at: user.updated_at ? new Date(user.updated_at).toISOString() : new Date().toISOString(),
  };
}

function progressForProfile(profile, progressByUser) {
  return progressByUser.get(profile.id) || progressByUser.get(profile.clerk_user_id) || {};
}

function statsForProfile(profile, statsByUser) {
  return statsByUser.get(profile.id) || statsByUser.get(profile.clerk_user_id) || {};
}

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json(res, 200, { ok: false, users: [], reason: "missing_supabase_server_env" });
  }

  try {
    const limit = Math.min(Math.max(Number(req.query?.limit) || 100, 1), 300);
    const profiles = await supabase(`profiles?select=id,clerk_user_id,username,profile_link,display_name,name,full_name,avatar_url,xp,streak,streak_count,role,updated_at&limit=${limit}`) || [];
    const progressRows = await supabase(`student_progress?select=user_id,xp,streak,topic_mastery,updated_at&order=updated_at.desc&limit=1000`).catch(() => []);
    const statsRows = await supabase(`user_stats?select=profile_id,total_xp,current_streak,updated_at&order=updated_at.desc&limit=1000`).catch(() => []);
    const progressByUser = new Map();
    progressRows.forEach((row) => {
      if (!progressByUser.has(row.user_id)) progressByUser.set(row.user_id, row);
    });
    const statsByUser = new Map();
    statsRows.forEach((row) => {
      if (!statsByUser.has(row.profile_id)) statsByUser.set(row.profile_id, row);
    });
    const clerkUsers = await listClerkUsers(limit);
    const merged = new Map();
    profiles.filter((profile) => profile.username || profile.display_name || profile.name).forEach((profile) => {
      const item = profileToPublic(profile, progressForProfile(profile, progressByUser), statsForProfile(profile, statsByUser));
      merged.set(item.clerk_user_id || item.id || item.username, item);
    });
    clerkUsers.forEach((user) => {
      const item = clerkToPublic(user);
      if (!merged.has(item.clerk_user_id)) merged.set(item.clerk_user_id, item);
    });
    const users = Array.from(merged.values())
      .sort((a, b) => (b.xp || 0) - (a.xp || 0) || (b.streak || 0) - (a.streak || 0) || String(b.updated_at || "").localeCompare(String(a.updated_at || "")))
      .slice(0, limit);
    return json(res, 200, { ok: true, users });
  } catch (error) {
    return json(res, 500, { ok: false, users: [], error: error?.message || "league_profiles_failed" });
  }
}
