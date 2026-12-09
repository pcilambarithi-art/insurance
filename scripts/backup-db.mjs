import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { loadEnvFiles } from "./load-env.mjs";

loadEnvFiles();

const { Pool } = pg;

const TABLES_TO_BACKUP = [
  "users",
  "customer_profiles",
  "admin_users",
  "states",
  "districts",
  "cities",
  "hospitals",
  "hospital_submissions",
  "insurance_providers",
  "insurance_services",
  "lic_plans",
  "lic_premium_rates",
  "insurance_enquiries",
  "enquiry_status_history",
  "audit_logs",
  "saved_quotations",
];

async function main() {
  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres";
  const pool = new Pool({ connectionString });
  const backupsDir = path.resolve(process.cwd(), "data", "backups");
  fs.mkdirSync(backupsDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = path.join(backupsDir, `galaxy-backup-${stamp}.json`);

  const payload = {
    generatedAt: new Date().toISOString(),
    database: "galaxy_insurance",
    tables: {},
  };

  try {
    for (const table of TABLES_TO_BACKUP) {
      const res = await pool.query(`SELECT * FROM ${table} ORDER BY id ASC`);
      payload.tables[table] = res.rows;
    }
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
    console.log(`[backup] Created backup: ${outPath}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[backup] Failed:", err);
  process.exit(1);
});
