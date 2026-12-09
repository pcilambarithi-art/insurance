import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { loadEnvFiles } from "./load-env.mjs";

loadEnvFiles();

const pgDataDir = path.resolve(
  process.cwd(),
  process.env.PGDATA_DIR || "./data/pgdata"
);
fs.mkdirSync(pgDataDir, { recursive: true });

const dbUrl = new URL(
  process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres"
);
const port = Number(dbUrl.port || 5433);
const host = dbUrl.hostname || "127.0.0.1";

const db = await PGlite.create({ dataDir: pgDataDir });

const server = new PGLiteSocketServer({
  db,
  port,
  host,
  maxConnections: 50,
  idleTimeout: 0,
});

await server.start();
console.log(
  `[pg-server] PostgreSQL socket server listening on ${host}:${port} (dataDir: ${pgDataDir})`
);

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[pg-server] Received ${signal}, shutting down cleanly...`);
  try {
    await server.stop();
    await db.close();
  } catch (err) {
    console.error("[pg-server] Error during shutdown:", err);
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
