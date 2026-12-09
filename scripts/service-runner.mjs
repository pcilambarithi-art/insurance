import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import pg from "pg";
import { loadEnvFiles } from "./load-env.mjs";

const rootDir = path.resolve(import.meta.dirname, "..");
process.chdir(rootDir);
loadEnvFiles(rootDir);

const { Pool } = pg;

const dataDir = path.join(rootDir, "data");
fs.mkdirSync(dataDir, { recursive: true });
const logPath = path.join(dataDir, "server.log");
const pidPath = path.join(dataDir, "service.json");

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  fs.appendFileSync(logPath, line);
  process.stdout.write(line);
}

function checkPort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(600);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
    socket.connect(port, host);
  });
}

async function waitForPort(host, port, maxMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await checkPort(host, port)) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

function runNodeScript(relScript, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(rootDir, relScript), ...args], {
      cwd: rootDir,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    });
    child.stdout.on("data", (d) => fs.appendFileSync(logPath, d));
    child.stderr.on("data", (d) => fs.appendFileSync(logPath, d));
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${relScript} exited with code ${code}`));
    });
  });
}

async function ensureDatabasePopulated() {
  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres";
  const pool = new Pool({ connectionString });
  try {
    await runNodeScript("scripts/migrate.mjs");
    const countRes = await pool.query(
      "SELECT COUNT(*)::int AS cnt FROM hospitals"
    );
    if ((countRes.rows[0]?.cnt ?? 0) === 0) {
      log("Database hospitals table empty; running initial Excel import...");
      await runNodeScript("scripts/import-hospitals.mjs");
    }
    const planRes = await pool.query(
      "SELECT COUNT(*)::int AS cnt FROM lic_plans"
    );
    if ((planRes.rows[0]?.cnt ?? 0) === 0) {
      log("LIC plans empty; running initial seed...");
      await runNodeScript("scripts/seed.mjs");
    }
  } finally {
    await pool.end();
  }
}

async function main() {
  const webPort = Number(process.env.PORT || 3000);
  if (await checkPort("127.0.0.1", webPort)) {
    log(`Galaxy Insurance web server is already listening on port ${webPort}.`);
    return;
  }

  const dbUrl = new URL(
    process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@127.0.0.1:5433/postgres"
  );
  const dbHost = dbUrl.hostname || "127.0.0.1";
  const dbPort = Number(dbUrl.port || 5433);

  let dbChild = null;
  if (!(await checkPort(dbHost, dbPort))) {
    log(`Starting PostgreSQL socket server on ${dbHost}:${dbPort}...`);
    const outFd = fs.openSync(logPath, "a");
    dbChild = spawn(process.execPath, [path.join(rootDir, "scripts", "db-server.mjs")], {
      cwd: rootDir,
      stdio: ["ignore", outFd, outFd],
      env: process.env,
    });
    const ok = await waitForPort(dbHost, dbPort, 45000);
    if (!ok) {
      throw new Error("Timed out starting PostgreSQL server.");
    }
  }

  await ensureDatabasePopulated();

  const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");
  if (!fs.existsSync(path.join(rootDir, ".next", "BUILD_ID"))) {
    log("No .next production build found; building production bundle...");
    await runNodeScript("node_modules/next/dist/bin/next", ["build"]);
  }

  log(`Starting Galaxy Insurance production server on http://0.0.0.0:${webPort} (PC & Mobile)...`);
  const outFd = fs.openSync(logPath, "a");
  const webChild = spawn(
    process.execPath,
    [nextBin, "start", "-H", "0.0.0.0", "-p", String(webPort)],
    {
      cwd: rootDir,
      stdio: ["ignore", outFd, outFd],
      env: process.env,
    }
  );

  fs.writeFileSync(
    pidPath,
    JSON.stringify(
      {
        runnerPid: process.pid,
        dbPid: dbChild?.pid ?? null,
        webPid: webChild.pid ?? null,
        port: webPort,
        startedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  function shutdown(sig) {
    log(`Received ${sig}; stopping Galaxy Insurance service...`);
    try {
      if (webChild && !webChild.killed) webChild.kill("SIGTERM");
      if (dbChild && !dbChild.killed) dbChild.kill("SIGINT");
      if (fs.existsSync(pidPath)) fs.unlinkSync(pidPath);
    } catch {}
    process.exit(0);
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  webChild.on("exit", (code) => {
    log(`Next.js server exited with code ${code}.`);
    if (dbChild && !dbChild.killed) dbChild.kill("SIGINT");
    if (fs.existsSync(pidPath)) {
      try {
        fs.unlinkSync(pidPath);
      } catch {}
    }
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  log(`Service runner fatal error: ${err.stack || err.message}`);
  process.exit(1);
});
