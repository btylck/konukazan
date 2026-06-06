const clientRequired = [
  ["VITE_CLERK_PUBLISHABLE_KEY", process.env.VITE_CLERK_PUBLISHABLE_KEY],
  ["VITE_SUPABASE_URL", process.env.VITE_SUPABASE_URL],
  ["VITE_SUPABASE_ANON_KEY", process.env.VITE_SUPABASE_ANON_KEY],
];

const serverOnly = [
  ["SUPABASE_DB_URL", process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL],
  ["SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY],
];

const optionalTest = [
  ["KONUKAZAN_TEST_EMAIL", process.env.KONUKAZAN_TEST_EMAIL],
  ["KONUKAZAN_TEST_PASSWORD", process.env.KONUKAZAN_TEST_PASSWORD],
];

function invalidPlaceholder(value = "") {
  return !value || String(value).includes("YOUR_") || String(value).includes("REPLACE") || String(value).includes("PROJE") || String(value).includes("xxx.supabase.co");
}

const missingClient = clientRequired.filter(([, value]) => invalidPlaceholder(value)).map(([name]) => name);
const missingServer = serverOnly.filter(([, value]) => invalidPlaceholder(value)).map(([name]) => name);
const missingTest = optionalTest.filter(([, value]) => invalidPlaceholder(value)).map(([name]) => name);

if (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_URL) {
  console.warn("Uyarı: Client için SUPABASE_URL/SUPABASE_ANON_KEY değil VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY kullan.");
}

if (process.env.VITE_SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("VITE_SUPABASE_SERVICE_ROLE_KEY kullanma. Service role key asla client'a açılmamalı.");
}

if (process.env.VITE_CLERK_SECRET_KEY || process.env.VITE_CLERK_SECRET) {
  throw new Error("Clerk secret key VITE_ prefix ile client'a acilmamalidir.");
}

const result = {
  status: missingClient.length ? "missing_client_env" : missingServer.length ? "ready_for_client_needs_server_env" : "ready",
  client: {
    ok: missingClient.length === 0,
    required: clientRequired.map(([name]) => name),
    missing: missingClient,
  },
  server: {
    ok: missingServer.length === 0,
    requiredForMigrationAndAdminSeed: serverOnly.map(([name]) => name),
    missing: missingServer,
  },
  smokeTest: {
    ok: missingTest.length === 0,
    requiredForSupabaseVerify: optionalTest.map(([name]) => name),
    missing: missingTest,
  },
};

console.log(JSON.stringify(result, null, 2));

if (missingClient.length) process.exit(1);
