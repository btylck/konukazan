/* global Buffer, process */

export const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
export const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

export function json(res, status, body) {
  res.status(status).json(body);
}

export function bearerToken(req) {
  const header = String(req.headers.authorization || "");
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1] || "";
}

export function decodeJwtPayload(token) {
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

export async function supabase(path, { method = "GET", body, prefer = "" } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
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

export function currentSeason(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = start.getUTCDay();
  const mondayOffset = (day + 6) % 7;
  start.setUTCDate(start.getUTCDate() - mondayOffset);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 7);
  const id = `season-${start.toISOString().slice(0, 10)}`;
  const diffMs = Math.max(0, end.getTime() - date.getTime());
  return {
    id,
    name: `${start.toLocaleDateString("tr-TR", { day: "2-digit", month: "short", timeZone: "UTC" })} sezonu`,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    remaining: `${Math.floor(diffMs / 86400000)}g ${Math.floor((diffMs % 86400000) / 3600000)}s`,
  };
}

export function primaryEmail(user) {
  const primaryId = user.primary_email_address_id;
  const email = user.email_addresses?.find((item) => item.id === primaryId) || user.email_addresses?.[0];
  return String(email?.email_address || "").trim().toLowerCase();
}

function cleanUsername(seed = "ogrenci") {
  return String(seed || "ogrenci")
    .replace("@", "")
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 24)
    .toLowerCase() || "ogrenci";
}

function clerkDisplayName(user, email = "") {
  const firstName = user.first_name || "";
  const lastName = user.last_name || "";
  return user.full_name || `${firstName} ${lastName}`.trim() || email.split("@")[0] || "KonuKazan ogrencisi";
}

export async function requestProfile(req) {
  const payload = decodeJwtPayload(bearerToken(req));
  const clerkUserId = payload?.sub || "";
  if (!clerkUserId) return null;
  const profileSelect = "id,clerk_user_id,email,username,role,xp,coins,streak,total_tests,total_correct,total_wrong";
  const rows = await supabase(`profiles?clerk_user_id=eq.${encodeURIComponent(clerkUserId)}&select=${profileSelect}&limit=1`).catch(() => []);
  if (rows?.[0]) return rows[0];
  if (!CLERK_SECRET_KEY) return null;
  const response = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkUserId)}`, {
    headers: { Authorization: `Bearer ${CLERK_SECRET_KEY}` },
  });
  if (!response.ok) return null;
  const user = await response.json();
  const email = primaryEmail(user);
  const rowsByEmail = await supabase(`profiles?email=eq.${encodeURIComponent(email)}&select=${profileSelect}&limit=1`).catch(() => []);
  if (rowsByEmail?.[0]) {
    const existing = rowsByEmail[0];
    if (existing.clerk_user_id !== clerkUserId) {
      const patched = await supabase(`profiles?id=eq.${encodeURIComponent(existing.id)}`, {
        method: "PATCH",
        prefer: "return=representation",
        body: {
          clerk_user_id: clerkUserId,
          provider: "clerk",
          last_login_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      }).catch(() => null);
      return patched?.[0] || { ...existing, clerk_user_id: clerkUserId };
    }
    return existing;
  }
  if (!email) return null;
  const username = cleanUsername(user.username || email.split("@")[0]);
  const displayName = clerkDisplayName(user, email);
  const profileBody = {
    clerk_user_id: clerkUserId,
    email,
    username,
    profile_link: `@${username}`,
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    display_name: displayName,
    name: displayName,
    full_name: displayName,
    role: "student",
    provider: "clerk",
    avatar_url: user.image_url || null,
    profile_completed: false,
    xp: 0,
    coins: 0,
    streak: 0,
    streak_count: 0,
    last_login_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const created = await supabase("profiles?on_conflict=clerk_user_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: profileBody,
  }).catch(() => null);
  if (created?.[0]) return created[0];
  const retryUsername = cleanUsername(`${username}_${clerkUserId.replace(/^user_/, "").slice(-6)}`);
  const retried = await supabase("profiles?on_conflict=clerk_user_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: { ...profileBody, username: retryUsername, profile_link: `@${retryUsername}` },
  }).catch(() => null);
  return retried?.[0] || null;
}

export function tierForXp(xp = 0) {
  const value = Number(xp) || 0;
  if (value >= 2400) return "diamond";
  if (value >= 1200) return "gold";
  if (value >= 500) return "silver";
  return "bronze";
}

export function tierLabel(tier = "bronze") {
  return { bronze: "Bronz Lig", silver: "Gümüş Lig", gold: "Altın Lig", diamond: "Elmas Lig" }[tier] || "Bronz Lig";
}

export async function ensureSeason() {
  const season = currentSeason();
  const existing = await supabase(`league_seasons?id=eq.${season.id}&select=*&limit=1`).catch(() => null);
  if (existing?.[0]) return { ...existing[0], remaining: season.remaining };
  const created = await supabase("league_seasons?on_conflict=id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: {
      id: season.id,
      name: season.name,
      tier: "bronze",
      starts_at: season.starts_at,
      ends_at: season.ends_at,
      status: "active",
      promotion_cutoff: 10,
    },
  });
  return { ...(created?.[0] || season), remaining: season.remaining };
}

export async function ensureRewards(seasonId) {
  const existing = await supabase(`league_rewards?season_id=eq.${encodeURIComponent(seasonId)}&select=*&order=rank_min.asc`).catch(() => []);
  if (existing?.length) return existing.filter((reward) => Number(reward.rank_min) === 1 && Number(reward.rank_max) === 1);
  const rows = [
    { season_id: seasonId, rank_min: 1, rank_max: 1, coin_amount: 500, reward_label: "500 coin + Elmas çerçeve", frame_key: "diamond_weekly" },
  ];
  return supabase("league_rewards?on_conflict=season_id,rank_min,rank_max", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: rows,
  });
}
