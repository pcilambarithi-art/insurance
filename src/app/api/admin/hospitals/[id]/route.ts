import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { adminHospitalSchema } from "@/lib/validation";
import { ensureHierarchyIds, recomputeGeoCounts } from "@/lib/hospital-sync";
import { cleanPincode, cleanWhitespace } from "@/lib/text-normalize";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const hospitalId = Number.parseInt(id, 10);
    if (!Number.isFinite(hospitalId)) {
      return NextResponse.json({ error: "Invalid hospital ID" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = adminHospitalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hospital update details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const providerCode = cleanWhitespace(d.providerCode);
    const hospitalName = cleanWhitespace(d.hospitalName);
    const address = cleanWhitespace(d.address);
    const pincode = cleanPincode(d.pincode);
    const rawState = cleanWhitespace(d.state);
    const rawDistrict = cleanWhitespace(d.district);
    const rawCity = cleanWhitespace(d.city);

    const updated = await withTransaction(async (client) => {
      const existing = await client.query(
        "SELECT id FROM hospitals WHERE id = $1",
        [hospitalId]
      );
      if (existing.rows.length === 0) {
        throw new Error("NOT_FOUND");
      }

      const geo = await ensureHierarchyIds(client, {
        state: rawState,
        district: rawDistrict,
        city: rawCity,
      });

      const res = await client.query(
        `UPDATE hospitals
         SET provider_code = $1,
             hospital_name = $2,
             address = $3,
             city = $4,
             pincode = $5,
             district = $6,
             state = $7,
             raw_city = $8,
             raw_district = $9,
             raw_state = $10,
             state_id = $11,
             district_id = $12,
             city_id = $13,
             is_active = $14,
             updated_at = NOW()
         WHERE id = $15
         RETURNING *`,
        [
          providerCode,
          hospitalName,
          address,
          geo.cityName,
          pincode,
          geo.districtName,
          geo.stateName,
          rawCity,
          rawDistrict,
          rawState,
          geo.stateId,
          geo.districtId,
          geo.cityId,
          d.isActive,
          hospitalId,
        ]
      );

      await recomputeGeoCounts(client);
      return res.rows[0];
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_HOSPITAL_UPDATED",
      entityType: "hospitals",
      entityId: hospitalId,
      details: { providerCode, hospitalName },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ hospital: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Hospital not found" }, { status: 404 });
    }
    console.error("[api/admin/hospitals/[id] PATCH] Error:", err);
    return NextResponse.json({ error: "Failed to update hospital." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const hospitalId = Number.parseInt(id, 10);
    if (!Number.isFinite(hospitalId)) {
      return NextResponse.json({ error: "Invalid hospital ID" }, { status: 400 });
    }

    const deleted = await withTransaction(async (client) => {
      const res = await client.query(
        "DELETE FROM hospitals WHERE id = $1 RETURNING id, provider_code, hospital_name",
        [hospitalId]
      );
      if (res.rows.length === 0) {
        throw new Error("NOT_FOUND");
      }
      await recomputeGeoCounts(client);
      return res.rows[0];
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_HOSPITAL_DELETED",
      entityType: "hospitals",
      entityId: hospitalId,
      details: deleted,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, deleted });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Hospital not found" }, { status: 404 });
    }
    console.error("[api/admin/hospitals/[id] DELETE] Error:", err);
    return NextResponse.json({ error: "Failed to delete hospital." }, { status: 500 });
  }
}
