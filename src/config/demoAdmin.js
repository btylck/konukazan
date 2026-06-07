export const DEMO_ADMIN_EMAIL =
  import.meta.env.VITE_DEMO_ADMIN_EMAIL || (import.meta.env.DEV ? "admin@gmail.com" : "");

export const DEMO_ADMIN_PASSWORD =
  import.meta.env.VITE_DEMO_ADMIN_PASSWORD || (import.meta.env.DEV ? "1234567890" : "");

export const DEMO_ADMIN_USER_ID = "demo-admin";

function normalizeEmail(email = "") {
  return String(email).trim().toLocaleLowerCase("tr");
}

export function isDemoAdminCredentials(email, password) {
  return Boolean(
    import.meta.env.DEV &&
      DEMO_ADMIN_EMAIL &&
      DEMO_ADMIN_PASSWORD &&
      normalizeEmail(email) === normalizeEmail(DEMO_ADMIN_EMAIL) &&
      String(password) === String(DEMO_ADMIN_PASSWORD),
  );
}

export function isDemoAdminProfile(profile = {}) {
  return Boolean(
    import.meta.env.DEV &&
    (
    profile.userId === DEMO_ADMIN_USER_ID ||
    profile.id === DEMO_ADMIN_USER_ID ||
    Boolean(DEMO_ADMIN_EMAIL && normalizeEmail(profile.email) === normalizeEmail(DEMO_ADMIN_EMAIL))
    )
  );
}

export function demoAdminUser() {
  return {
    id: DEMO_ADMIN_USER_ID,
    email: DEMO_ADMIN_EMAIL,
    user_metadata: {
      name: "KonuKazan Admin",
      full_name: "KonuKazan Admin",
      firstName: "Admin",
      first_name: "Admin",
      lastName: "KonuKazan",
      last_name: "KonuKazan",
      username: "admin",
      displayName: "Admin",
      display_name: "Admin",
      role: "admin",
      grade: "8. sınıf",
      goal: "Platform yönetimi",
      gender: "male",
      profileCompleted: true,
      profile_completed: true,
    },
    app_metadata: { provider: "demo-admin" },
  };
}
