import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";

declare global {
  var __galaxyPgPool: Pool | undefined;
  var __galaxyDbBootPromise: Promise<void> | undefined;
  var __galaxyDbVerified: boolean | undefined;
}

const DEFAULT_DATABASE_URL =
  "postgresql://postgres:postgres@127.0.0.1:5433/postgres";

function getDatabaseUrl(): string {
  return process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
}

function isTcpPortOpen(host: string, port: number): Promise<boolean> {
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
    socket.connect(port, host);
  });
}

function getPoolSslConfig(connectionString: string) {
  if (
    process.env.DATABASE_SSL === "true" ||
    connectionString.includes(".proxy.rlwy.net")
  ) {
    return { rejectUnauthorized: false };
  }
  return undefined;
}

async function ensureLocalDatabaseRunning(): Promise<void> {
  if (global.__galaxyDbVerified) return;
  if (
    process.env.SKIP_DB_AUTOSTART === "true" ||
    Boolean(process.env.RAILWAY_ENVIRONMENT_NAME)
  ) {
    global.__galaxyDbVerified = true;
    return;
  }

  if (!global.__galaxyDbBootPromise) {
    global.__galaxyDbBootPromise = (async () => {
      try {
        const parsed = new URL(getDatabaseUrl());
        const host = parsed.hostname || "127.0.0.1";
        const port = Number(parsed.port || 5433);
        const isLocal = host === "127.0.0.1" || host === "localhost";
        if (!isLocal) {
          global.__galaxyDbVerified = true;
          return;
        }

        if (await isTcpPortOpen(host, port)) {
          global.__galaxyDbVerified = true;
          return;
        }

        const scriptPath = path.resolve(process.cwd(), "scripts", "db-server.mjs");
        if (!fs.existsSync(scriptPath)) {
          return;
        }

        const logDir = path.resolve(process.cwd(), "data");
        fs.mkdirSync(logDir, { recursive: true });
        const outFd = fs.openSync(path.join(logDir, "db-server.log"), "a");

        const child = spawn(process.execPath, [scriptPath], {
          cwd: process.cwd(),
          detached: true,
          stdio: ["ignore", outFd, outFd],
          env: process.env,
        });
        child.unref();

        const startedAt = Date.now();
        while (Date.now() - startedAt < 25000) {
          if (await isTcpPortOpen(host, port)) {
            global.__galaxyDbVerified = true;
            return;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } finally {
        global.__galaxyDbBootPromise = undefined;
      }
    })();
  }

  await global.__galaxyDbBootPromise;
}

export function getPool(): Pool {
  if (!global.__galaxyPgPool) {
    const connectionString = getDatabaseUrl();
    global.__galaxyPgPool = new Pool({
      connectionString,
      ssl: getPoolSslConfig(connectionString),
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    global.__galaxyPgPool.on("error", (err) => {
      global.__galaxyDbVerified = false;
      console.error("[galaxy-db] Unexpected idle client error:", err.message);
    });
  }
  return global.__galaxyPgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  await ensureLocalDatabaseRunning();
  const pool = getPool();
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  await ensureLocalDatabaseRunning();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
