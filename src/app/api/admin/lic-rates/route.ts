import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const upsertRateSchema = z.object({
  planId: z.number().int().positive(),
  age: z.number().int().min(0).max(80),
  policyTerm: z.number().int().min(5).max(100),
  ppt: z.number().int().min(1).max(100),
  ratePer1000: z.number().positive().max(2000),
  sourceNote: z.string().trim().max(255).optional().default("Admin updated rate"),
});

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const planId = Number(searchParams.get("planId"));
    if (!Number.isFinite(planId)) {
      return NextResponse.json({ error: "planId query parameter required" }, { status: 400 });
    }

    const res = await query(
      `SELECT id, plan_id, age, policy_term, ppt, rate_per_1000, source_note, updated_at
       FROM lic_premium_rates
       WHERE plan_id = $1
       ORDER BY policy_term ASC, ppt ASC, age ASC`,
      [planId]
    );
    return NextResponse.json({
      items: res.rows.map((r) => ({ ...r, rate_per_1000: Number(r.rate_per_1000) })),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load LIC rates." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = upsertRateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid LIC rate entry" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const res = await query(
      `INSERT INTO lic_premium_rates (plan_id, age, policy_term, ppt, rate_per_1000, source_note, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (plan_id, age, policy_term, ppt) DO UPDATE SET
         rate_per_1000 = EXCLUDED.rate_per_1000,
         source_note = EXCLUDED.source_note,
         updated_at = NOW()
       RETURNING *`,
      [d.planId, d.age, d.policyTerm, d.ppt, d.ratePer1000, d.sourceNote]
    );

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_LIC_RATE_UPSERTED",
      entityType: "lic_premium_rates",
      entityId: res.rows[0].id,
      details: d,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ rate: res.rows[0] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save LIC rate." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "Rate ID required" }, { status: 400 });
    }
    await query("DELETE FROM lic_premium_rates WHERE id = $1", [id]);

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_LIC_RATE_DELETED",
      entityType: "lic_premium_rates",
      entityId: id,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete LIC rate." }, { status: 500 });
  }
}
