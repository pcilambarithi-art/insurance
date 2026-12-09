import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { adminServiceSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

function toSlug(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  try {
    await requireAdmin();
    const res = await query(
      `SELECT s.*, p.name AS provider_name, p.short_name AS provider_short_name
       FROM insurance_services s
       JOIN insurance_providers p ON p.id = s.provider_id
       ORDER BY p.sort_order ASC, s.sort_order ASC, s.id ASC`
    );
    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load services." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = adminServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid service details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = `${toSlug(d.slug || d.title)}-${Math.floor(100 + Math.random() * 900)}`;

    const res = await query(
      `INSERT INTO insurance_services
        (provider_id, slug, title, category, summary, description, assistance_points, disclaimer, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)
       RETURNING *`,
      [
        d.providerId,
        slug,
        d.title,
        d.category,
        d.summary,
        d.description,
        JSON.stringify(d.assistancePoints),
        d.disclaimer,
        d.isActive,
        d.sortOrder,
      ]
    );

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_SERVICE_CREATED",
      entityType: "insurance_services",
      entityId: res.rows[0].id,
      details: { title: d.title, providerId: d.providerId },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ service: res.rows[0] }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/services POST] Error:", err);
    return NextResponse.json({ error: "Failed to create service." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "Service ID required" }, { status: 400 });
    }
    const parsed = adminServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid service details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const res = await query(
      `UPDATE insurance_services
       SET provider_id = $1,
           title = $2,
           category = $3,
           summary = $4,
           description = $5,
           assistance_points = $6::jsonb,
           disclaimer = $7,
           is_active = $8,
           sort_order = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        d.providerId,
        d.title,
        d.category,
        d.summary,
        d.description,
        JSON.stringify(d.assistancePoints),
        d.disclaimer,
        d.isActive,
        d.sortOrder,
        id,
      ]
    );
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_SERVICE_UPDATED",
      entityType: "insurance_services",
      entityId: id,
      details: { title: d.title },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ service: res.rows[0] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update service." }, { status: 500 });
  }
}
