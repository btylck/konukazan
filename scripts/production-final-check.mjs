import { spawnSync } from "node:child_process";

const checks = [
  ["validate:supabase-env", "npm", ["run", "validate:supabase-env"]],
  ["validate:questions", "npm", ["run", "validate:questions"]],
  ["lint", "npm", ["run", "lint"]],
  ["build", "npm", ["run", "build"]],
  ["verify:routes", "npm", ["run", "verify:routes"]],
];

function run(name, command, args, options = {}) {
  console.log(`\n=== ${name} ===`);
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: "pipe",
    shell: process.platform === "win32",
    ...options,
  });
  if (result.stdout?.trim()) console.log(result.stdout.trim());
  if (result.stderr?.trim()) console.error(result.stderr.trim());
  return result.status === 0;
}

const summary = [];

for (const [name, command, args] of checks) {
  summary.push({ name, ok: run(name, command, args) });
}

const hasDbUrl = Boolean(process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL);
const hasVerifyEnv = Boolean(
  (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL) &&
  (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY) &&
  process.env.KONUKAZAN_TEST_EMAIL &&
  process.env.KONUKAZAN_TEST_PASSWORD
);

if (hasDbUrl) {
  summary.push({ name: "supabase:migrate", ok: run("supabase:migrate", "npm", ["run", "supabase:migrate"]) });
} else {
  summary.push({ name: "supabase:migrate", ok: false, skipped: true, reason: "SUPABASE_DB_URL/DATABASE_URL/POSTGRES_URL yok" });
}

if (hasVerifyEnv) {
  summary.push({ name: "supabase:verify", ok: run("supabase:verify", "npm", ["run", "supabase:verify"]) });
} else {
  summary.push({ name: "supabase:verify", ok: false, skipped: true, reason: "VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, KONUKAZAN_TEST_EMAIL veya KONUKAZAN_TEST_PASSWORD eksik" });
}

const passed = summary.filter((item) => item.ok).length;
const skipped = summary.filter((item) => item.skipped).length;
const failed = summary.filter((item) => !item.ok && !item.skipped).length;
const score = failed ? 90 : skipped ? 98 : 100;

console.log("\n=== production final summary ===");
console.log(JSON.stringify({ status: failed ? "failed" : skipped ? "ready_needs_live_env" : "ok", score, passed, skipped, failed, checks: summary }, null, 2));

if (failed) process.exit(1);
if (skipped) process.exit(2);
