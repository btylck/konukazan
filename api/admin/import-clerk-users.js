/* global Buffer, process */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || "btylck@gmail.com").toLowerCase();
const ADMIN_EMAILS = new Set([ADMIN_EMAIL, "btylck@gmail.com", "tyclk@gmail.com"]);

function json(res, status, body) {
  res.status(status).json(body);
}

function requestBody(req) {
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

function requestAdminEmail(req) {
  const body = requestBody(req);
  return String(req.headers["x-konukazan-admin-email"] || body.adminEmail || "").trim().toLowerCase();
}

function bearerToken(req) {
  const header = String(req.headers.authorization || "");
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || "";
}

function decodeJwtPayload(token) {
  const [, payload] = String(token || "").split(".");
  if (!payload) return null;
  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

async function fetchClerkUser(userId) {
  if (!CLERK_SECRET_KEY || !userId) return null;
  const response = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${CLERK_SECRET_KEY}` },
  });
  if (!response.ok) return null;
  return response.json();
}

async function resolveRequestAdmin(req) {
  const fallbackEmail = requestAdminEmail(req);
  if (!CLERK_SECRET_KEY) return ADMIN_EMAILS.has(fallbackEmail);

  const payload = decodeJwtPayload(bearerToken(req));
  const clerkUser = await fetchClerkUser(payload?.sub);
  const email = primaryEmail(clerkUser || {}).toLowerCase();
  const username = cleanUsername(clerkUser?.username || email.split("@")[0] || "");
  return ADMIN_EMAILS.has(email) || username === "btylck";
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

async function supabase(path, { method = "GET", body, prefer = "resolution=merge-duplicates,return=minimal" } = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Supabase request failed");
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function listClerkUsers() {
  const users = [];
  let offset = 0;
  const limit = 100;
  while (offset < 500) {
    const response = await fetch(`https://api.clerk.com/v1/users?limit=${limit}&offset=${offset}`, {
      headers: { Authorization: `Bearer ${CLERK_SECRET_KEY}` },
    });
    if (!response.ok) throw new Error(`Clerk users fetch failed: ${response.status}`);
    const batch = await response.json();
    const items = Array.isArray(batch) ? batch : batch?.data || [];
    users.push(...items);
    if (items.length < limit) break;
    offset += limit;
  }
  return users;
}

function connectionError(error, source) {
  const cause = error?.cause;
  const detail = cause?.code || cause?.message || error?.message || "unknown_error";
  return `${source}: ${detail}`;
}

function clerkUserToProfileRow(user, usedUsernames) {
  const email = primaryEmail(user).toLowerCase();
  const seed = cleanUsername(user.username || email.split("@")[0] || user.first_name || "ogrenci");
  let username = email === ADMIN_EMAIL ? "btylck" : seed;
  if (usedUsernames.has(username) && username !== "btylck") {
    username = cleanUsername(`${username}_${String(user.id || "").replace(/^user_/, "").slice(-6)}`);
  }
  usedUsernames.add(username);
  const firstName = user.first_name || "";
  const lastName = user.last_name || "";
  const fullName = user.full_name || `${firstName} ${lastName}`.trim() || username;
  const metadataRole = String(user.public_metadata?.role || user.private_metadata?.role || "").toLowerCase();
  const role = ADMIN_EMAILS.has(email) || username === "btylck" || username === "tyclk"
    ? "admin"
    : ["teacher", "parent", "institution", "editor"].includes(metadataRole)
      ? metadataRole
      : "student";
  return {
    clerk_user_id: user.id,
    email,
    username,
    profile_link: `@${username}`,
    first_name: firstName || "Konu",
    last_name: lastName || "Kazan",
    display_name: fullName,
    name: fullName,
    full_name: fullName,
    role,
    provider: "clerk",
    avatar_url: user.image_url || null,
    last_login_at: user.last_sign_in_at ? new Date(user.last_sign_in_at).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

function rowToPayload(profile, progressByUser = new Map()) {
  const progress = progressByUser.get(profile.id) || progressByUser.get(profile.clerk_user_id) || {};
  const xp = Math.max(Number(profile.xp) || 0, Number(progress.xp) || 0);
  const streak = Math.max(Number(profile.streak || profile.streak_count) || 0, Number(progress.streak) || 0);
  return {
    id: profile.id || profile.clerk_user_id || profile.email || profile.username,
    clerkUserId: profile.clerk_user_id || "",
    email: profile.email || "",
    username: profile.username || "",
    displayName: profile.display_name || profile.name || profile.full_name || profile.username || profile.email || "Kullanici",
    role: profile.role || "student",
    provider: profile.provider || "clerk",
    avatarUrl: profile.avatar_url || "",
    xp,
    streak,
    profileCompleted: Boolean(profile.profile_completed),
    lastLoginAt: profile.last_login_at,
    loginCount: profile.login_count || 0,
    createdAt: profile.created_at,
    updatedAt: progress.updated_at || profile.updated_at,
  };
}

async function upsertProfileRow(row) {
  const query = row.clerk_user_id
    ? `profiles?clerk_user_id=eq.${encodeURIComponent(row.clerk_user_id)}&select=id,username&limit=1`
    : `profiles?email=eq.${encodeURIComponent(row.email)}&select=id,username&limit=1`;
  const existing = await supabase(query, { prefer: "" }).catch(() => []);
  const existingId = existing?.[0]?.id;
  if (existingId) {
    await supabase(`profiles?id=eq.${encodeURIComponent(existingId)}`, {
      method: "PATCH",
      body: row,
      prefer: "return=minimal",
    });
    return true;
  }
  try {
    await supabase("profiles", { method: "POST", body: row });
    return true;
  } catch {
    if (row.username === "btylck") return false;
    const retry = {
      ...row,
      username: cleanUsername(`${row.username}_${String(row.clerk_user_id || "").replace(/^user_/, "").slice(-6)}`),
    };
    retry.profile_link = `@${retry.username}`;
    await supabase("profiles", { method: "POST", body: retry }).catch(() => null);
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json(res, 200, { ok: false, skipped: true, reason: "missing_supabase_server_env" });
  }
  if (!(await resolveRequestAdmin(req))) {
    return json(res, 403, { ok: false, error: "admin_required" });
  }

  try {
    let imported = 0;
    let importWarning = "";
    const users = CLERK_SECRET_KEY
      ? await listClerkUsers().catch((error) => {
        importWarning = connectionError(error, "clerk_sync_failed");
        return [];
      })
      : [];
    const usedUsernames = new Set();
    const rows = users.map((user) => clerkUserToProfileRow(user, usedUsernames)).filter((row) => row.clerk_user_id && row.email);

    for (const row of rows) {
      await upsertProfileRow(row);
      imported += 1;
    }

    const profiles = await supabase("profiles?select=id,clerk_user_id,email,username,profile_link,display_name,name,full_name,role,provider,avatar_url,xp,streak,streak_count,profile_completed,last_login_at,login_count,created_at,updated_at&order=updated_at.desc&limit=300", {
      prefer: "",
    }) || [];
    const progressRows = await supabase("student_progress?select=user_id,xp,streak,updated_at&order=updated_at.desc&limit=1000", {
      prefer: "",
    }).catch(() => []);
    const progressByUser = new Map();
    progressRows.forEach((row) => {
      if (!progressByUser.has(row.user_id)) progressByUser.set(row.user_id, row);
    });
    const leagueFlags = await supabase("league_flags?select=id,season_id,user_id,reason,severity,status,details,created_at&status=eq.open&order=created_at.desc&limit=20", {
      prefer: "",
    }).catch(() => []);
    const merged = new Map();
    profiles.forEach((profile) => merged.set(profile.clerk_user_id || profile.email || profile.username, rowToPayload(profile, progressByUser)));
    rows.forEach((row) => {
      const key = row.clerk_user_id || row.email || row.username;
      if (!merged.has(key)) merged.set(key, rowToPayload(row));
    });
    const usersPayload = Array.from(merged.values()).sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    const metrics = {
      totalUsers: usersPayload.length,
      completedProfiles: usersPayload.filter((user) => user.profileCompleted).length,
      googleUsers: usersPayload.filter((user) => String(user.email || "").toLowerCase().includes("@gmail.com")).length,
      admins: usersPayload.filter((user) => user.role === "admin").length,
      weeklySolved: usersPayload.reduce((sum, user) => sum + (Number(user.xp) || 0), 0),
    };

    return json(res, 200, {
      ok: true,
      imported,
      clerkImportSkipped: !CLERK_SECRET_KEY,
      importWarning,
      metrics,
      users: usersPayload,
      leagueFlags,
    });
  } catch (error) {
    return json(res, 500, { ok: false, error: connectionError(error, "supabase_read_failed") });
  }
}
