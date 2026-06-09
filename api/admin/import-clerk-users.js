/* global process */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;
const ADMIN_EMAIL = (process.env.VITE_ADMIN_EMAIL || "btylck@gmail.com").toLowerCase();

function json(res, status, body) {
  res.status(status).json(body);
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

async function supabase(path, { method = "GET", body } = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Supabase request failed");
  }
  return response;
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

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !CLERK_SECRET_KEY) {
    return json(res, 200, { ok: false, skipped: true, reason: "missing_server_env" });
  }

  try {
    const users = await listClerkUsers();
    const usedUsernames = new Set();
    const rows = users
      .map((user) => {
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
        const role = email === ADMIN_EMAIL || username === "btylck"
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
      })
      .filter((row) => row.clerk_user_id && row.email);

    if (rows.length) {
      await supabase("profiles?on_conflict=clerk_user_id", { method: "POST", body: rows });
    }

    return json(res, 200, { ok: true, imported: rows.length });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "import_failed" });
  }
}
