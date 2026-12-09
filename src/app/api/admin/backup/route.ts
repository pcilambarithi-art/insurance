import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

const BACKUP_TABLES = [
  "customer_profiles",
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
];

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();

    const tables: Record<string, unknown[]> = {};
    for (const t of BACKUP_TABLES) {
      const res = await query(`SELECT * FROM ${t} ORDER BY id ASC`);
      tables[t] = res.rows;
    }

    const usersSafe = await query(
      "SELECT id, email, role, is_active, created_at, updated_at FROM users ORDER BY id ASC"
    );
    tables.users_metadata = usersSafe.rows;

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_DATABASE_BACKUP_DOWNLOADED",
      entityType: "database",
      ipAddress: getClientIp(request),
    });

    const json = JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        brand: "GALAXY INSURANCE",
        tables,
      },
      null,
      2
    );

    return new NextResponse(json, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="galaxy-insurance-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to generate backup." }, { status: 500 });
  }
}
