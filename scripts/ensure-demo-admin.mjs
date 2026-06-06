import { createClient } from "@supabase/supabase-js";

const isProduction = process.env.NODE_ENV === "production" || process.env.VITE_APP_ENV === "production";
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.DEMO_ADMIN_EMAIL || process.env.VITE_DEMO_ADMIN_EMAIL || "admin@gmail.com";
const password = process.env.DEMO_ADMIN_PASSWORD || process.env.VITE_DEMO_ADMIN_PASSWORD || "1234567890";

if (isProduction) {
  throw new Error("Demo admin seed production ortamında çalıştırılamaz.");
}

if (!url || !serviceRoleKey) {
  throw new Error("SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.");
}

const supabase = createClient(url, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const { data: userResult, error: createError } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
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
    profileCompleted: true,
    profile_completed: true,
  },
});

if (createError && !String(createError.message || "").includes("already registered")) {
  throw createError;
}

let user = userResult?.user;
if (!user) {
  const { data: listResult, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) throw listError;
  user = listResult.users.find((item) => item.email?.toLocaleLowerCase("tr") === email.toLocaleLowerCase("tr"));
}

if (!user?.id) throw new Error("Demo admin Auth kullanıcısı bulunamadı.");

const { error: profileError } = await supabase.from("profiles").upsert({
  id: user.id,
  user_id: user.id,
  email,
  username: "admin",
  first_name: "Admin",
  last_name: "KonuKazan",
  full_name: "KonuKazan Admin",
  display_name: "Admin",
  name: "KonuKazan Admin",
  role: "admin",
  grade: "8. sınıf",
  goal: "Platform yönetimi",
  provider: "email",
  profile_completed: true,
  profile_link: "@admin",
  theme: "light",
}, { onConflict: "id" });

if (profileError) throw profileError;

console.log(`Demo admin hazır: ${email} (${user.id})`);
