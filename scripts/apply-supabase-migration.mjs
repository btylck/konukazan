import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const migrationsDir = resolve("supabase/migrations");
const dbUrl = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL;

if (!dbUrl) {
  console.error("SUPABASE_DB_URL, DATABASE_URL veya POSTGRES_URL gerekli.");
  console.error("Ornek: $env:SUPABASE_DB_URL='postgresql://postgres:...@db.xxx.supabase.co:5432/postgres'; npm run supabase:migrate");
  process.exit(1);
}

if (!existsSync(migrationsDir)) {
  console.error(`Migration klasoru bulunamadi: ${migrationsDir}`);
  process.exit(1);
}

const migrationPaths = readdirSync(migrationsDir)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => resolve(migrationsDir, file));

if (!migrationPaths.length) {
  console.error("Uygulanacak migration bulunamadi.");
  process.exit(1);
}

for (const migrationPath of migrationPaths) {
  console.log(`\n=== applying ${migrationPath} ===`);
  const result = spawnSync("psql", [dbUrl, "-v", "ON_ERROR_STOP=1", "-f", migrationPath], {
    encoding: "utf8",
    stdio: "pipe",
    shell: process.platform === "win32",
  });

  if (result.error) {
    console.error("psql calistirilamadi. PostgreSQL client kurulu olmali veya PATH icinde psql bulunmali.");
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(result.stdout);
    console.error(result.stderr);
    process.exit(result.status || 1);
  }

  if (result.stdout.trim()) console.log(result.stdout.trim());
}

console.log("\nSupabase production migration dosyalari basariyla uygulandi.");
