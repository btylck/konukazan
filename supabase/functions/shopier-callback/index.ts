const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SHOPIER_API_KEY = Deno.env.get("SHOPIER_API_KEY") || "";
const SHOPIER_API_SECRET = Deno.env.get("SHOPIER_API_SECRET") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SITE_URL = (Deno.env.get("PUBLIC_SITE_URL") || Deno.env.get("SITE_URL") || "http://127.0.0.1:5173").replace(/\/$/, "");

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: corsHeaders });
}

function encode(value: unknown) {
  return encodeURIComponent(String(value ?? ""));
}

function getField(fields: Record<string, string>, ...names: string[]) {
  for (const name of names) {
    if (fields[name]) return fields[name];
  }
  return "";
}

function monthFromNow() {
  const date = new Date();
  date.setMonth(date.getMonth() + 1);
  return date.toISOString();
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a[index] ^ b[index];
  }
  return diff === 0;
}

function base64ToBytes(value = "") {
  try {
    return Uint8Array.from(atob(value.replace(/\s/g, "+")), (char) => char.charCodeAt(0));
  } catch {
    return new Uint8Array();
  }
}

async function hmacBytes(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}

async function verifyShopierSignature(fields: Record<string, string>) {
  const orderId = getField(fields, "platform_order_id", "Platform_order_id");
  const randomNr = getField(fields, "random_nr", "random");
  const signature = getField(fields, "signature", "Signature");
  if (!orderId || !randomNr || !signature) return false;

  const expected = await hmacBytes(`${randomNr}${orderId}`, SHOPIER_API_SECRET);
  const received = base64ToBytes(signature);
  return timingSafeEqualBytes(received, expected);
}

async function readFields(request: Request) {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    return Object.fromEntries(Object.entries(body).map(([key, value]) => [key, String(value ?? "")]));
  }

  const form = await request.formData();
  return Object.fromEntries([...form.entries()].map(([key, value]) => [key, String(value)]));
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

async function patchProfileByOrder(orderId: string, body: Record<string, unknown>) {
  const rows = await rest(`profiles?plus_order_id=eq.${encode(orderId)}&select=id`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Shopier siparişi için profil bulunamadı.");
  }
  return rows[0];
}

function redirectPage(status: "success" | "cancelled" | "error", httpStatus = 200) {
  const target = `${SITE_URL}/app/plus?checkout=${status}`;
  return new Response(
    `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=${target}"><title>KonuKazan+</title></head><body><script>window.location.replace(${JSON.stringify(target)});</script></body></html>`,
    {
      status: httpStatus,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
      },
    },
  );
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!SHOPIER_API_KEY || !SHOPIER_API_SECRET || !SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json({ error: "Shopier callback is not configured." }, 503);
  }

  try {
    const fields = await readFields(request);
    const apiKey = getField(fields, "API_key", "api_key");
    const orderId = getField(fields, "platform_order_id", "Platform_order_id");
    const status = getField(fields, "status", "Status");
    const paymentId = getField(fields, "payment_id", "Payment_id");

    if (!orderId || apiKey !== SHOPIER_API_KEY) {
      return json({ error: "Invalid Shopier callback." }, 400);
    }

    const verified = await verifyShopierSignature(fields);
    if (!verified) return json({ error: "Invalid Shopier signature." }, 400);

    if (status !== "success") {
      await patchProfileByOrder(orderId, {
        plus_payment_status: status || "failed",
        updated_at: new Date().toISOString(),
      });
      return redirectPage("cancelled");
    }

    await patchProfileByOrder(orderId, {
      plan: "plus",
      is_plus: true,
      plus_started_at: new Date().toISOString(),
      plus_expires_at: monthFromNow(),
      plus_source: "shopier",
      daily_test_limit: null,
      used_daily_tests: 0,
      last_limit_reset_at: new Date().toISOString().slice(0, 10),
      plus_badges: ["KonuKazan+", "Ödeme Onaylı"],
      shopier_payment_id: paymentId || null,
      plus_payment_status: "paid",
      updated_at: new Date().toISOString(),
    });

    return redirectPage("success");
  } catch (error) {
    return json({ error: error?.message || "Shopier callback could not be processed." }, 500);
  }
});
