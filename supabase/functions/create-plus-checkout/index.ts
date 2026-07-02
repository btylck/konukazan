const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") || "";
const STRIPE_PLUS_PRICE_ID = Deno.env.get("STRIPE_PLUS_PRICE_ID") || "";
const STRIPE_PLUS_MODE = Deno.env.get("STRIPE_PLUS_MODE") || "subscription";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SITE_URL = (Deno.env.get("PUBLIC_SITE_URL") || Deno.env.get("SITE_URL") || "http://127.0.0.1:5173").replace(/\/$/, "");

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

function safeReturnPath(value = "") {
  const path = String(value || "/app/plus");
  if (!path.startsWith("/") || path.startsWith("//")) return "/app/plus";
  return path.slice(0, 160);
}

async function createStripeCheckout(profile: any, returnPath: string) {
  const mode = STRIPE_PLUS_MODE === "payment" ? "payment" : "subscription";
  const successUrl = `${SITE_URL}${safeReturnPath(returnPath)}?checkout=success`;
  const cancelUrl = `${SITE_URL}${safeReturnPath(returnPath)}?checkout=cancelled`;
  const form = new URLSearchParams();
  form.set("mode", mode);
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("client_reference_id", profile.id);
  form.set("customer_email", profile.email || "");
  form.set("line_items[0][price]", STRIPE_PLUS_PRICE_ID);
  form.set("line_items[0][quantity]", "1");
  form.set("metadata[profile_id]", profile.id);
  form.set("metadata[product]", "konukazan_plus");
  form.set("metadata[user_email]", profile.email || "");
  if (mode === "subscription") {
    form.set("subscription_data[metadata][profile_id]", profile.id);
    form.set("subscription_data[metadata][product]", "konukazan_plus");
  } else {
    form.set("payment_intent_data[metadata][profile_id]", profile.id);
    form.set("payment_intent_data[metadata][product]", "konukazan_plus");
  }

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result?.error?.message || "Stripe checkout session could not be created.");
  }
  return result;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!STRIPE_SECRET_KEY || !STRIPE_PLUS_PRICE_ID || !SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json({ error: "Plus ödeme altyapısı henüz yapılandırılmadı." }, 503);
  }

  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Ödeme için geçerli oturum gerekiyor." }, 401);
    const body = await request.json().catch(() => ({}));
    const profile = await findProfile({ token, body });
    if (!profile?.id) return json({ error: "Ödeme için kullanıcı profili bulunamadı." }, 404);
    if (profile.is_plus && profile.plan === "plus") return json({ active: true });

    const session = await createStripeCheckout(profile, body.returnPath || "/app/plus");
    return json({ url: session.url, sessionId: session.id });
  } catch (error) {
    return json({ error: error?.message || "Ödeme başlatılamadı." }, 500);
  }
});
