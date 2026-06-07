const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || "btylck@gmail.com").trim().toLocaleLowerCase("tr");
const ADMIN_USERNAME = "btylck";

export function normalizeAdminEmail(email = "") {
  return String(email).trim().toLocaleLowerCase("tr");
}

export function isBtylckAdminIdentity(identity = {}) {
  const email = normalizeAdminEmail(identity.email || identity.primaryEmail || identity.primary_email || "");
  const username = String(identity.username || "").trim().toLocaleLowerCase("tr");
  return Boolean((ADMIN_EMAIL && email === ADMIN_EMAIL) || username === ADMIN_USERNAME);
}

export function clerkUserEmail(user) {
  return user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || user?.email || "";
}

export function clerkUserIsBtylckAdmin(user) {
  return isBtylckAdminIdentity({
    email: clerkUserEmail(user),
    username: user?.username,
  });
}

export function normalizeRoleForBtylck(value, identity = {}) {
  const role = String(value || "").trim().toLowerCase();
  if (role === "admin") return isBtylckAdminIdentity(identity) ? "admin" : "student";
  return ["student", "teacher", "parent", "institution", "editor"].includes(role) ? role : "student";
}
