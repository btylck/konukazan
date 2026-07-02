import { getAccessToken, SUPABASE_ANON_KEY, SUPABASE_URL, supabaseReady } from "./supabaseAuth";

function submitShopierPaymentForm(formAction, fields) {
  if (!formAction || !fields || typeof fields !== "object") {
    throw new Error("Shopier ödeme formu alınamadı.");
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = formAction;
  form.acceptCharset = "UTF-8";
  form.style.display = "none";

  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value ?? "");
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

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
  submitShopierPaymentForm(result.formAction, result.fields);
  return result;
}
