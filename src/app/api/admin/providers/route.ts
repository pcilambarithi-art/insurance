import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { adminProviderSchema } from "@/lib/validation";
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
      "SELECT * FROM insurance_providers ORDER BY sort_order ASC, id ASC"
    );
    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load providers." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = adminProviderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid provider payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = d.slug ? toSlug(d.slug) : toSlug(d.shortName || d.name);

    const res = await query(
      `INSERT INTO insurance_providers
        (slug, name, short_name, category, tagline, description, website_url, is_featured, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        slug,
        d.name,
        d.shortName,
        d.category,
        d.tagline,
        d.description,
        d.websiteUrl,
        d.isFeatured,
        d.isActive,
        d.sortOrder,
      ]
    );

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_PROVIDER_CREATED",
      entityType: "insurance_providers",
      entityId: res.rows[0].id,
      details: { name: d.name, slug },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ provider: res.rows[0] }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/providers POST] Error:", err);
    return NextResponse.json({ error: "Failed to create provider." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "Provider ID required" }, { status: 400 });
    }
    const parsed = adminProviderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid provider payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const res = await query(
      `UPDATE insurance_providers
       SET name = $1,
           short_name = $2,
           category = $3,
           tagline = $4,
           description = $5,
           website_url = $6,
           is_featured = $7,
           is_active = $8,
           sort_order = $9,
           updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [
        d.name,
        d.shortName,
        d.category,
        d.tagline,
        d.description,
        d.websiteUrl,
        d.isFeatured,
        d.isActive,
        d.sortOrder,
        id,
      ]
    );
    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_PROVIDER_UPDATED",
      entityType: "insurance_providers",
      entityId: id,
      details: { name: d.name },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ provider: res.rows[0] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update provider." }, { status: 500 });
  }
}
