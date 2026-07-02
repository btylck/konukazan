const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SHOPIER_API_KEY = Deno.env.get("SHOPIER_API_KEY") || "";
const SHOPIER_API_SECRET = Deno.env.get("SHOPIER_API_SECRET") || "";
const SHOPIER_PLUS_AMOUNT = Deno.env.get("SHOPIER_PLUS_AMOUNT") || "149.00";
const SHOPIER_WEBSITE_INDEX = Deno.env.get("SHOPIER_WEBSITE_INDEX") || "1";
const SHOPIER_PAYMENT_URL = Deno.env.get("SHOPIER_PAYMENT_URL") || "https://www.shopier.com/ShowProduct/api_pay4.php";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: corsHeaders });
}

function encode(value: unknown) {
  return encodeURIComponent(String(value ?? ""));
}

function decodeJwtPayload(token = "") {
  try {
    const payload = token.split(".")[1] || "";
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const jsonText = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
    return JSON.parse(jsonText);
  } catch {
    return {};
  }
}

function isUuid(value = "") {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value));
}

async function rest(path: string, options: RequestInit & { headers?: Record<string, string> } = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(data?.message || data?.hint || "Supabase request failed.");
  return data;
}

async function patchProfile(profileId: string, body: Record<string, unknown>) {
  return rest(`profiles?id=eq.${encode(profileId)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(body),
  });
}

async function hmacBase64(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(digest)));
}

function stableBuyerId(value = "") {
  let hash = 0;
  for (const char of value) {
    hash = ((hash << 5) - hash + char.charCodeAt(0)) >>> 0;
  }
  return String(hash || Date.now()).slice(0, 12);
}

function splitName(profile: any) {
  const first = String(profile.first_name || profile.name || profile.display_name || "Konu").trim().split(/\s+/)[0] || "Konu";
  const last = String(profile.last_name || profile.name || profile.display_name || "Kazan").trim().split(/\s+/).slice(1).join(" ") || "Kazan";
  return { first, last };
}

async function findProfile({ token, body }: { token: string; body: any }) {
  const claims = decodeJwtPayload(token);
  const subject = String(claims.sub || claims.user_id || claims.clerk_user_id || "");
  const email = String(claims.email || "").toLowerCase();
  const requestedProfileId = String(body.profileId || "");

  if (isUuid(subject)) {
    const rows = await rest(`profiles?or=(id.eq.${encode(subject)},user_id.eq.${encode(subject)})&select=*&limit=1`).catch(() => []);
    if (rows?.[0]) return rows[0];
  }
  if (subject) {
    const rows = await rest(`profiles?clerk_user_id=eq.${encode(subject)}&select=*&limit=1`).catch(() => []);
    if (rows?.[0]) return rows[0];
  }
  if (isUuid(requestedProfileId) && email) {
    const rows = await rest(`profiles?id=eq.${encode(requestedProfileId)}&select=*&limit=1`).catch(() => []);
    const profile = rows?.[0];
    if (profile && String(profile.email || "").toLowerCase() === email) return profile;
  }
  return null;
}

async function createShopierForm(profile: any) {
  const { first, last } = splitName(profile);
  const orderId = `kkp-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const randomNr = String(Math.floor(100000 + Math.random() * 900000));
  const currency = "0";
  const amountValue = Number(String(SHOPIER_PLUS_AMOUNT || 0).replace(",", "."));
  if (!Number.isFinite(amountValue) || amountValue <= 0) {
    throw new Error("Shopier Plus tutarı geçerli değil.");
  }
  const amount = amountValue.toFixed(2);
  const callbackUrl = `${SUPABASE_URL}/functions/v1/shopier-callback`;
  const fields: Record<string, string> = {
    API_key: SHOPIER_API_KEY,
    website_index: SHOPIER_WEBSITE_INDEX,
    platform_order_id: orderId,
    product_name: "KonuKazan+ Premium Üyelik",
    product_type: "1",
    buyer_name: first,
    buyer_surname: last,
    buyer_email: profile.email || "ogrenci@konukazan.com",
    buyer_account_age: "0",
    buyer_id_nr: stableBuyerId(profile.id),
    buyer_phone: "5555555555",
    billing_address: "KonuKazan dijital üyelik",
    billing_city: profile.city || "Istanbul",
    billing_country: "Turkey",
    billing_postcode: "34000",
    shipping_address: "KonuKazan dijital üyelik",
    shipping_city: profile.city || "Istanbul",
    shipping_country: "Turkey",
    shipping_postcode: "34000",
    total_order_value: amount,
    currency,
    platform: "0",
    is_in_frame: "0",
    current_language: "0",
    modul_version: "1.0.4",
    random_nr: randomNr,
    signature: await hmacBase64(`${randomNr}${orderId}${amount}${currency}`, SHOPIER_API_SECRET),
    callback: callbackUrl,
  };

  await patchProfile(profile.id, {
    plus_order_id: orderId,
    plus_payment_status: "pending",
    plus_source: "shopier",
    updated_at: new Date().toISOString(),
  });
  return { formAction: SHOPIER_PAYMENT_URL, fields, orderId };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!SHOPIER_API_KEY || !SHOPIER_API_SECRET || !SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json({ error: "Shopier ödeme altyapısı henüz yapılandırılmadı." }, 503);
  }

  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Ödeme için geçerli oturum gerekiyor." }, 401);
    const body = await request.json().catch(() => ({}));
    const profile = await findProfile({ token, body });
    if (!profile?.id) return json({ error: "Ödeme için kullanıcı profili bulunamadı." }, 404);
    if (profile.is_plus && profile.plan === "plus") return json({ active: true });

    return json(await createShopierForm(profile));
  } catch (error) {
    return json({ error: error?.message || "Ödeme başlatılamadı." }, 500);
  }
});
