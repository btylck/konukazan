import { getAccessToken, SUPABASE_ANON_KEY, SUPABASE_URL, supabaseReady } from "./supabaseAuth";

export async function startPlusCheckout({ user, returnPath = "/app/plus" } = {}) {
  if (!supabaseReady) {
    throw new Error("Plus ödemesi için canlı Supabase bağlantısı gerekiyor.");
  }
  const token = getAccessToken();
  if (!token) {
    throw new Error("Ödeme başlatmak için giriş yapmalısın.");
  }

  const response = await fetch(`${SUPABASE_URL}/functions/v1/create-plus-checkout`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      profileId: user?.userId || "",
      returnPath,
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || "Ödeme oturumu başlatılamadı.");
  }
  if (result.active) return result;
  if (!result.url) {
    throw new Error("Ödeme bağlantısı alınamadı.");
  }
  window.location.assign(result.url);
  return result;
}
