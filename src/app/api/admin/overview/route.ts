import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();

    const kpiRes = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM hospitals WHERE is_active = TRUE) AS total_hospitals,
        (SELECT COUNT(*)::int FROM states WHERE hospital_count > 0) AS total_states,
        (SELECT COUNT(*)::int FROM districts WHERE hospital_count > 0) AS total_districts,
        (SELECT COUNT(*)::int FROM cities WHERE hospital_count > 0) AS total_cities,
        (SELECT COUNT(*)::int FROM hospital_submissions WHERE status = 'pending') AS pending_submissions,
        (SELECT COUNT(*)::int FROM hospital_submissions WHERE status = 'approved') AS approved_submissions,
        (SELECT COUNT(*)::int FROM hospital_submissions WHERE status = 'rejected') AS rejected_submissions,
        (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers,
        (SELECT COUNT(*)::int FROM users WHERE role = 'customer' AND created_at >= NOW() - INTERVAL '30 days') AS new_customers_30d,
        (SELECT COUNT(*)::int FROM insurance_enquiries) AS total_enquiries,
        (SELECT COUNT(*)::int FROM insurance_enquiries WHERE status = 'new') AS new_enquiries,
        (SELECT COUNT(*)::int FROM insurance_providers WHERE is_active = TRUE) AS active_providers,
        (SELECT COUNT(*)::int FROM insurance_services WHERE is_active = TRUE) AS active_services,
        (SELECT COUNT(*)::int FROM lic_plans WHERE is_active = TRUE) AS active_lic_plans
    `);

    const topStatesRes = await query(
      `SELECT name, hospital_count FROM states WHERE hospital_count > 0 ORDER BY hospital_count DESC LIMIT 8`
    );

    const recentAuditRes = await query(
      `SELECT al.id, al.actor_role, al.action, al.entity_type, al.entity_id, al.details, al.created_at, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.actor_user_id
       ORDER BY al.created_at DESC
       LIMIT 25`
    );

    return NextResponse.json({
      kpis: kpiRes.rows[0],
      topStates: topStatesRes.rows,
      recentAuditLogs: recentAuditRes.rows,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/overview GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
