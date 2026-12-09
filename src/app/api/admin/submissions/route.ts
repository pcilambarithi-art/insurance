import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const params: unknown[] = [];
    let whereClause = "";
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      params.push(status);
      whereClause = "WHERE hs.status = $1";
    }

    const res = await query(
      `SELECT hs.*,
              u.email AS submitter_email,
              cp.full_name AS submitter_name,
              cp.phone AS submitter_phone,
              h.provider_code AS published_provider_code,
              COALESCE((
                SELECT json_agg(json_build_object(
                  'id', existing.id,
                  'provider_code', existing.provider_code,
                  'hospital_name', existing.hospital_name,
                  'city', existing.city,
                  'district', existing.district,
                  'state', existing.state
                ))
                FROM (
                  SELECT id, provider_code, hospital_name, city, district, state
                  FROM hospitals
                  WHERE is_active = TRUE
                    AND LOWER(state) = LOWER(hs.state)
                    AND LOWER(district) = LOWER(hs.district)
                    AND (
                      LOWER(hospital_name) = LOWER(hs.hospital_name)
                      OR hospital_name ILIKE '%' || LEFT(hs.hospital_name, 14) || '%'
                    )
                  LIMIT 5
                ) existing
              ), '[]'::json) AS potential_duplicates
       FROM hospital_submissions hs
       JOIN users u ON u.id = hs.submitted_by_user_id
       LEFT JOIN customer_profiles cp ON cp.user_id = u.id
       LEFT JOIN hospitals h ON h.id = hs.published_hospital_id
       ${whereClause}
       ORDER BY
         CASE hs.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
         hs.created_at DESC`,
      params
    );

    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/submissions GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to load hospital submissions." },
      { status: 500 }
    );
  }
}
