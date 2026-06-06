import { brandConfig } from "../config/brand";

const defaultNames = new Set([
  "",
  "konu",
  "konukazan",
  "konu kazan",
  "konukazan kocu",
  "konukazan koçu",
  "konukazan ogrencisi",
  "konukazan öğrencisi",
  brandConfig.appName.toLocaleLowerCase("tr-TR"),
  brandConfig.defaultStudentName.toLocaleLowerCase("tr-TR"),
  brandConfig.defaultFirstName.toLocaleLowerCase("tr-TR"),
  `${brandConfig.defaultFirstName} ${brandConfig.defaultLastName}`.toLocaleLowerCase("tr-TR"),
]);

function normalizeName(value = "") {
  return String(value)
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c");
}

function titleCaseFirst(value = "") {
  const clean = String(value).trim().replace(/^@+/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ");
  const first = clean.split(" ")[0] || "";
  if (!first) return "";
  return first.charAt(0).toLocaleUpperCase("tr-TR") + first.slice(1).toLocaleLowerCase("tr-TR");
}

export function studentDisplayName(state = {}, fallback = "Öğrenci") {
  const candidates = [
    state.displayName,
    state.display_name,
    `${state.firstName || state.first_name || ""} ${state.lastName || state.last_name || ""}`.trim(),
    state.name,
    state.full_name,
  ];
  const value = candidates.find((item) => {
    const normalized = normalizeName(item);
    return normalized && !defaultNames.has(normalized);
  });
  return titleCaseFirst(value || fallback) || fallback;
}
