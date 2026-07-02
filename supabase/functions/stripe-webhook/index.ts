const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: corsHeaders });
}

function encode(value: unknown) {
  return encodeURIComponent(String(value ?? ""));
}

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a = "", b = "") {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

async function verifyStripeSignature(rawBody: string, signatureHeader = "", secret = "") {
  const parts = Object.fromEntries(signatureHeader.split(",").map((part) => {
    const [key, value] = part.split("=");
    return [key, value];
  }));
  const timestamp = parts.t;
  const signatures = signatureHeader
    .split(",")
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));
  if (!timestamp || !signatures.length) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${rawBody}`));
  const expected = hex(digest);
  return signatures.some((signature) => timingSafeEqual(signature, expected));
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

function monthFromNow() {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}

async function activatePlusFromCheckout(session: any) {
  const profileId = session?.client_reference_id || session?.metadata?.profile_id || "";
  const paid = session?.payment_status === "paid" || session?.status === "complete";
  if (!profileId || !paid || session?.metadata?.product !== "konukazan_plus") return { ignored: true };

  const isPaymentMode = session?.mode === "payment";
  const body = {
    plan: "plus",
    is_plus: true,
    plus_started_at: new Date().toISOString(),
    plus_expires_at: isPaymentMode ? monthFromNow() : null,
    plus_source: "stripe",
    daily_test_limit: null,
    used_daily_tests: 0,
    last_limit_reset_at: new Date().toISOString().slice(0, 10),
    plus_badges: ["KonuKazan+", "Ödeme Onaylı"],
    stripe_customer_id: session.customer || null,
    stripe_subscription_id: session.subscription || null,
    plus_checkout_session_id: session.id || null,
    plus_payment_status: session.payment_status || session.status || "paid",
    updated_at: new Date().toISOString(),
  };
  await rest(`profiles?id=eq.${encode(profileId)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(body),
  });
  return { activated: true, profileId };
}

async function deactivateSubscription(subscription: any) {
  const subscriptionId = subscription?.id || "";
  if (!subscriptionId) return { ignored: true };
  const body = {
    plan: "free",
    is_plus: false,
    plus_expires_at: new Date().toISOString(),
    daily_test_limit: 3,
    plus_payment_status: subscription.status || "canceled",
    updated_at: new Date().toISOString(),
  };
  await rest(`profiles?stripe_subscription_id=eq.${encode(subscriptionId)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(body),
  });
  return { deactivated: true, subscriptionId };
}

async function markSubscriptionPaymentStatus(invoice: any) {
  const subscriptionId = invoice?.subscription || "";
  if (!subscriptionId) return { ignored: true };
  await rest(`profiles?stripe_subscription_id=eq.${encode(subscriptionId)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      plus_payment_status: invoice.status || "payment_failed",
      updated_at: new Date().toISOString(),
    }),
  });
  return { updated: true, subscriptionId };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!STRIPE_WEBHOOK_SECRET || !SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json({ error: "Stripe webhook is not configured." }, 503);
  }

  try {
    const rawBody = await request.text();
    const signature = request.headers.get("stripe-signature") || "";
    const verified = await verifyStripeSignature(rawBody, signature, STRIPE_WEBHOOK_SECRET);
    if (!verified) return json({ error: "Invalid Stripe signature." }, 400);

    const event = JSON.parse(rawBody);
    if (event.type === "checkout.session.completed") {
      return json(await activatePlusFromCheckout(event.data?.object));
    }
    if (event.type === "customer.subscription.deleted") {
      return json(await deactivateSubscription(event.data?.object));
    }
    if (event.type === "invoice.payment_failed") {
      return json(await markSubscriptionPaymentStatus(event.data?.object));
    }
    return json({ received: true, ignored: event.type });
  } catch (error) {
    return json({ error: error?.message || "Webhook could not be processed." }, 500);
  }
});
