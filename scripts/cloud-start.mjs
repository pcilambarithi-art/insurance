import path from "node:path";
import { spawn } from "node:child_process";
import pg from "pg";
import { loadEnvFiles } from "./load-env.mjs";

loadEnvFiles();

const { Pool } = pg;

function getPoolConfig() {
  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres";
  const useSsl =
    process.env.DATABASE_SSL === "true" ||
    connectionString.includes(".proxy.rlwy.net");
  return {
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  };
}

async function waitForDatabase(maxMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const pool = new Pool(getPoolConfig());
    try {
      await pool.query("SELECT 1");
      await pool.end();
      return;
    } catch (err) {
      await pool.end().catch(() => {});
      console.log(
        `[cloud-start] Waiting for PostgreSQL (${err instanceof Error ? err.message : "connecting"})...`
      );
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("Timed out waiting for PostgreSQL connection.");
}

function runScript(relPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.resolve(process.cwd(), relPath)], {
      stdio: "inherit",
      env: process.env,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${relPath} exited with code ${code}`));
    });
  });
}

async function bootstrapDatabase() {
  await waitForDatabase();
  await runScript("scripts/migrate.mjs");

  const pool = new Pool(getPoolConfig());
  try {
    const hospRes = await pool.query("SELECT COUNT(*)::int AS cnt FROM hospitals");
    if ((hospRes.rows[0]?.cnt ?? 0) === 0) {
      console.log("[cloud-start] Empty hospitals table detected — importing 10,891 hospitals...");
      await runScript("scripts/import-hospitals.mjs");
    }

    const planRes = await pool.query("SELECT COUNT(*)::int AS cnt FROM lic_plans");
    if ((planRes.rows[0]?.cnt ?? 0) === 0) {
      console.log("[cloud-start] Empty LIC plans detected — seeding initial plans & services...");
      await runScript("scripts/seed.mjs");
    } else if (process.env.SEED_ADMIN_PASSWORD) {
      // Ensure admin exists when SEED_ADMIN_PASSWORD is configured
      await runScript("scripts/seed.mjs");
    }
  } finally {
    await pool.end();
  }
}

async function main() {
  await bootstrapDatabase();

  const port = String(process.env.PORT || 3000);
  const nextBin = path.resolve(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );
  console.log(`[cloud-start] Launching Next.js server on 0.0.0.0:${port}...`);
  const nextChild = spawn(
    process.execPath,
    [nextBin, "start", "-H", "0.0.0.0", "-p", port],
    {
      stdio: "inherit",
      env: process.env,
    }
  );

  process.on("SIGINT", () => nextChild.kill("SIGINT"));
  process.on("SIGTERM", () => nextChild.kill("SIGTERM"));
  nextChild.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((err) => {
  console.error("[cloud-start] Fatal startup error:", err);
  process.exit(1);
});
