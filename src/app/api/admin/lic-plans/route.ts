import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const updatePlanSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(2).max(200),
  tagline: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().max(3000).optional().default(""),
  bonusRatePer1000: z.number().min(0).max(500),
  fabRatePer1000: z.number().min(0).max(500),
  guaranteedAdditionPer1000: z.number().min(0).max(500),
  gstFirstYearPct: z.number().min(0).max(50),
  gstRenewalPct: z.number().min(0).max(50),
  gstNote: z.string().trim().max(500).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const res = await query(
      `SELECT lp.*,
              (SELECT COUNT(*)::int FROM lic_premium_rates lpr WHERE lpr.plan_id = lp.id) AS rate_count
       FROM lic_plans lp
       ORDER BY lp.plan_number::int ASC`
    );
    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load LIC plans." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = updatePlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid LIC plan configuration" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const res = await query(
      `UPDATE lic_plans
       SET name = $1,
           tagline = $2,
           description = $3,
           bonus_rate_per_1000 = $4,
           fab_rate_per_1000 = $5,
           guaranteed_addition_per_1000 = $6,
           gst_first_year_pct = $7,
           gst_renewal_pct = $8,
           gst_note = $9,
           is_active = $10,
           updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        d.name,
        d.tagline,
        d.description,
        d.bonusRatePer1000,
        d.fabRatePer1000,
        d.guaranteedAdditionPer1000,
        d.gstFirstYearPct,
        d.gstRenewalPct,
        d.gstNote,
        d.isActive,
        d.id,
      ]
    );
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "LIC plan not found" }, { status: 404 });
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_LIC_PLAN_UPDATED",
      entityType: "lic_plans",
      entityId: d.id,
      details: {
        name: d.name,
        bonusRatePer1000: d.bonusRatePer1000,
        gstFirstYearPct: d.gstFirstYearPct,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ plan: res.rows[0] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update LIC plan." }, { status: 500 });
  }
}
