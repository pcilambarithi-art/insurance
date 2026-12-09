import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { adminHospitalSchema } from "@/lib/validation";
import { ensureHierarchyIds, recomputeGeoCounts } from "@/lib/hospital-sync";
import { cleanPincode, cleanWhitespace } from "@/lib/text-normalize";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const state = cleanWhitespace(searchParams.get("state"));
    const district = cleanWhitespace(searchParams.get("district"));
    const city = cleanWhitespace(searchParams.get("city"));
    const q = cleanWhitespace(searchParams.get("q"));
    const includeInactive = searchParams.get("includeInactive") === "true";

    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "25", 10) || 25));
    const offset = (page - 1) * pageSize;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!includeInactive) {
      conditions.push("h.is_active = TRUE");
    }
    if (state) {
      params.push(state.toLowerCase());
      conditions.push(`LOWER(h.state) = $${params.length}`);
    }
    if (district) {
      params.push(district.toLowerCase());
      conditions.push(`LOWER(h.district) = $${params.length}`);
    }
    if (city) {
      params.push(city.toLowerCase());
      conditions.push(`LOWER(h.city) = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      conditions.push(`(
        h.hospital_name ILIKE $${idx}
        OR h.provider_code ILIKE $${idx}
        OR h.city ILIKE $${idx}
        OR h.district ILIKE $${idx}
        OR h.state ILIKE $${idx}
        OR h.pincode ILIKE $${idx}
      )`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM hospitals h ${whereClause}`,
      params
    );
    const totalCount = countRes.rows[0]?.total ?? 0;

    const itemsRes = await query(
      `SELECT h.*
       FROM hospitals h
       ${whereClause}
       ORDER BY h.id DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, offset]
    );

    return NextResponse.json({
      items: itemsRes.rows,
      totalCount,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/hospitals GET] Error:", err);
    return NextResponse.json({ error: "Failed to fetch hospitals." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const parsed = adminHospitalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hospital details" },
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

    const created = await withTransaction(async (client) => {
      const existing = await client.query(
        "SELECT id FROM hospitals WHERE LOWER(provider_code) = LOWER($1)",
        [providerCode]
      );
      if (existing.rows.length > 0) {
        throw new Error("DUPLICATE_CODE");
      }

      const geo = await ensureHierarchyIds(client, {
        state: rawState,
        district: rawDistrict,
        city: rawCity,
      });

      const maxSnoRes = await client.query<{ next_sno: number }>(
        "SELECT COALESCE(MAX(s_no), 0)::int + 1 AS next_sno FROM hospitals"
      );

      const insRes = await client.query(
        `INSERT INTO hospitals
          (s_no, provider_code, hospital_name, address, city, pincode, district, state,
           raw_city, raw_district, raw_state, state_id, district_id, city_id, source, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'admin_created', $15)
         RETURNING *`,
        [
          maxSnoRes.rows[0].next_sno,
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
        ]
      );

      await recomputeGeoCounts(client);
      return insRes.rows[0];
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_HOSPITAL_CREATED",
      entityType: "hospitals",
      entityId: created.id,
      details: { providerCode, hospitalName },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ hospital: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "DUPLICATE_CODE") {
      return NextResponse.json(
        { error: "A hospital with this Provider Code already exists." },
        { status: 409 }
      );
    }
    console.error("[api/admin/hospitals POST] Error:", err);
    return NextResponse.json({ error: "Failed to add hospital." }, { status: 500 });
  }
}
