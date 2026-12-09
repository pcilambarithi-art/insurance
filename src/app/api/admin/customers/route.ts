import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { cleanWhitespace } from "@/lib/text-normalize";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = cleanWhitespace(searchParams.get("q"));

    const params: unknown[] = [];
    let filterSql = "";
    if (q) {
      params.push(`%${q}%`);
      filterSql = `AND (
        u.email ILIKE $1
        OR cp.full_name ILIKE $1
        OR cp.phone ILIKE $1
        OR cp.city ILIKE $1
        OR cp.state ILIKE $1
      )`;
    }

    const res = await query(
      `SELECT u.id, u.email, u.is_active, u.created_at,
              cp.full_name, cp.phone, cp.alternate_phone, cp.city, cp.district, cp.state, cp.pincode,
              (SELECT COUNT(*)::int FROM insurance_enquiries e WHERE e.user_id = u.id) AS enquiry_count,
              (SELECT COUNT(*)::int FROM hospital_submissions hs WHERE hs.submitted_by_user_id = u.id) AS submission_count
       FROM users u
       LEFT JOIN customer_profiles cp ON cp.user_id = u.id
       WHERE u.role = 'customer' ${filterSql}
       ORDER BY u.created_at DESC`,
      params
    );

    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load customers." }, { status: 500 });
  }
}
