import { spawn } from "node:child_process";
import net from "node:net";
import { loadEnvFiles } from "./load-env.mjs";

loadEnvFiles();

const dbUrl = new URL(
  process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres"
);
const host = dbUrl.hostname || "127.0.0.1";
const port = Number(dbUrl.port || 5433);

function checkPort(targetHost, targetPort) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      resolve(false);
    });
    socket.connect(targetPort, targetHost);
  });
}

async function waitForPort(targetHost, targetPort, maxMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await checkPort(targetHost, targetPort)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

function runNodeScript(scriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath], {
      stdio: "inherit",
      env: process.env,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${scriptPath} exited with code ${code}`));
    });
  });
}

async function main() {
  const alreadyRunning = await checkPort(host, port);
  let dbProc = null;

  if (!alreadyRunning) {
    console.log(`[setup-db] Starting local PostgreSQL server on ${host}:${port}...`);
    dbProc = spawn(process.execPath, ["scripts/db-server.mjs"], {
      stdio: "inherit",
      env: process.env,
    });
    const ready = await waitForPort(host, port, 45000);
    if (!ready) {
      dbProc.kill();
      throw new Error("Timed out waiting for PostgreSQL socket server to start.");
    }
  } else {
    console.log(`[setup-db] Using running PostgreSQL server on ${host}:${port}`);
  }

  try {
    await runNodeScript("scripts/migrate.mjs");
    await runNodeScript("scripts/import-hospitals.mjs");
    await runNodeScript("scripts/seed.mjs");
    console.log("[setup-db] All database migrations, Excel hospital import, and seeding completed.");
  } finally {
    if (dbProc) {
      dbProc.kill("SIGINT");
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

main().catch((err) => {
  console.error("[setup-db] Error:", err);
  process.exit(1);
});
