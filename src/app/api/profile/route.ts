import { NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { query } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET() {
  try {
    const session = await requireAuth();

    const profileRes = await query(
      `SELECT u.id AS user_id, u.email, u.role, u.created_at,
              cp.full_name, cp.phone, cp.alternate_phone, cp.date_of_birth,
              cp.address, cp.city, cp.district, cp.state, cp.pincode, cp.preferred_contact_mode
       FROM users u
       LEFT JOIN customer_profiles cp ON cp.user_id = u.id
       WHERE u.id = $1`,
      [session.userId]
    );

    const enquiriesRes = await query(
      `SELECT e.id, e.provider_name, e.service_name, e.customer_name, e.phone, e.email,
              e.city, e.subject, e.message, e.calculator_snapshot, e.status,
              e.created_at, e.updated_at,
              COALESCE(
                (SELECT json_agg(json_build_object(
                  'old_status', h.old_status,
                  'new_status', h.new_status,
                  'remarks', h.remarks,
                  'created_at', h.created_at
                ) ORDER BY h.created_at ASC)
                FROM enquiry_status_history h WHERE h.enquiry_id = e.id),
                '[]'::json
              ) AS status_history
       FROM insurance_enquiries e
       WHERE e.user_id = $1
       ORDER BY e.created_at DESC`,
      [session.userId]
    );

    const submissionsRes = await query(
      `SELECT hs.id, hs.hospital_name, hs.state, hs.district, hs.city, hs.address,
              hs.pincode, hs.notes, hs.status, hs.review_notes, hs.published_hospital_id,
              hs.created_at, hs.reviewed_at,
              h.provider_code AS published_provider_code
       FROM hospital_submissions hs
       LEFT JOIN hospitals h ON h.id = hs.published_hospital_id
       WHERE hs.submitted_by_user_id = $1
       ORDER BY hs.created_at DESC`,
      [session.userId]
    );

    const quotationsRes = await query(
      `SELECT sq.id, sq.quote_number, sq.input_payload, sq.result_payload, sq.created_at,
              lp.plan_number, lp.name AS plan_name
       FROM saved_quotations sq
       JOIN lic_plans lp ON lp.id = sq.plan_id
       WHERE sq.user_id = $1
       ORDER BY sq.created_at DESC
       LIMIT 20`,
      [session.userId]
    );

    return NextResponse.json({
      profile: profileRes.rows[0] || null,
      enquiries: enquiriesRes.rows,
      submissions: submissionsRes.rows,
      quotations: quotationsRes.rows,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/profile GET] Error:", err);
    return NextResponse.json({ error: "Failed to load profile." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const dob = d.dateOfBirth && d.dateOfBirth.trim() ? d.dateOfBirth.trim() : null;

    await query(
      `INSERT INTO customer_profiles
        (user_id, full_name, phone, alternate_phone, date_of_birth, address, city, district, state, pincode, preferred_contact_mode, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         phone = EXCLUDED.phone,
         alternate_phone = EXCLUDED.alternate_phone,
         date_of_birth = EXCLUDED.date_of_birth,
         address = EXCLUDED.address,
         city = EXCLUDED.city,
         district = EXCLUDED.district,
         state = EXCLUDED.state,
         pincode = EXCLUDED.pincode,
         preferred_contact_mode = EXCLUDED.preferred_contact_mode,
         updated_at = NOW()`,
      [
        session.userId,
        d.fullName,
        d.phone,
        d.alternatePhone,
        dob,
        d.address,
        d.city,
        d.district,
        d.state,
        d.pincode,
        d.preferredContactMode,
      ]
    );

    await recordAuditLog({
      actorUserId: session.userId,
      actorRole: session.role,
      action: "CUSTOMER_PROFILE_UPDATED",
      entityType: "customer_profiles",
      entityId: session.userId,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/profile PATCH] Error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
