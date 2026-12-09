import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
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
    socket.once("error", () => resolve(false));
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

const alreadyRunning = await checkPort(host, port);
let dbProc = null;

if (!alreadyRunning) {
  console.log(`[galaxy-start] Launching PostgreSQL socket server on ${host}:${port}...`);
  dbProc = spawn(process.execPath, ["scripts/db-server.mjs"], {
    stdio: "inherit",
    env: process.env,
  });
  const ok = await waitForPort(host, port, 20000);
  if (!ok) {
    console.error("[galaxy-start] Database failed to start.");
    dbProc.kill();
    process.exit(1);
  }
}

const nextBin = path.resolve(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const nextProc = spawn(process.execPath, [nextBin, "start"], {
  stdio: "inherit",
  env: process.env,
});

function cleanup() {
  if (nextProc && !nextProc.killed) nextProc.kill("SIGINT");
  if (dbProc && !dbProc.killed) dbProc.kill("SIGINT");
  process.exit(0);
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
nextProc.on("exit", (code) => {
  if (dbProc && !dbProc.killed) dbProc.kill("SIGINT");
  process.exit(code ?? 0);
});
