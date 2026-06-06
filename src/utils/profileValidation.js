export function normalizeUsername(value) {
  return String(value || "").trim().toLocaleLowerCase("tr");
}

const unsafeWords = [
  "amk",
  "aq",
  "orospu",
  "siktir",
  "sik",
  "piç",
  "pic",
  "göt",
  "got",
  "yarrak",
  "yarak",
  "mal",
  "salak",
  "aptal",
  "gerizekali",
  "gerizekalı",
  "bok",
];

export function hasUnsafeLanguage(value) {
  const normalized = String(value || "")
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ğüşıöç_ ]/gi, "");
  return unsafeWords.some((word) => normalized.includes(word));
}

export function validateSafeName(value, label = "Bu alan") {
  const text = String(value || "").trim();
  if (!text) return `${label} boş bırakılamaz.`;
  if (text.length > 30) return `${label} en fazla 30 karakter olabilir.`;
  if (hasUnsafeLanguage(text)) return `${label} uygun değil.`;
  return "";
}

export function validateDisplayName(value) {
  const text = String(value || "").trim();
  if (!text) return "Lütfen adını yaz.";
  if (text.length < 2) return "Ad en az 2 karakter olmalı.";
  if (text.length > 20) return "Ad en fazla 20 karakter olabilir.";
  if (hasUnsafeLanguage(text)) return "Bu ad uygun değil.";
  return "";
}

export function validateUsername(value) {
  const username = normalizeUsername(value);
  if (!username) return "Kullanıcı adı boş bırakılamaz.";
  if (username.length < 3) return "Kullanıcı adı en az 3 karakter olmalı.";
  if (username.length > 10) return "Kullanıcı adı en fazla 10 karakter olabilir.";
  if (!/^[a-z0-9_]+$/.test(username)) return "Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir.";
  if (hasUnsafeLanguage(username)) return "Bu kullanıcı adı uygun değil.";
  return "";
}

export function usernameErrorFromBackend(result) {
  if (!result || result.ok) return "";
  if (result.reason === "taken") return "Bu kullanıcı adı zaten alınmış.";
  if (result.reason === "too_short") return "Kullanıcı adı en az 3 karakter olmalı.";
  if (result.reason === "too_long") return "Kullanıcı adı en fazla 10 karakter olabilir.";
  if (result.reason === "invalid_chars") return "Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir.";
  if (result.reason === "unsafe") return "Bu kullanıcı adı uygun değil.";
  return result.message || "Kullanıcı adı kontrol edilemedi.";
}
