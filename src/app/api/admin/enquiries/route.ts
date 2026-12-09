import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { adminEnquiryUpdateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const params: unknown[] = [];
    let where = "";
    if (
      status &&
      ["new", "in_review", "contacted", "quoted", "closed"].includes(status)
    ) {
      params.push(status);
      where = "WHERE e.status = $1";
    }

    const res = await query(
      `SELECT e.*,
              u.email AS account_email,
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
       LEFT JOIN users u ON u.id = e.user_id
       ${where}
       ORDER BY e.created_at DESC`,
      params
    );

    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load enquiries." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const enquiryId = Number(body.id);
    if (!Number.isFinite(enquiryId)) {
      return NextResponse.json({ error: "Enquiry ID required" }, { status: 400 });
    }

    const parsed = adminEnquiryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry update" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    const updated = await withTransaction(async (client) => {
      const existing = await client.query<{ status: string }>(
        "SELECT status FROM insurance_enquiries WHERE id = $1 FOR UPDATE",
        [enquiryId]
      );
      if (existing.rows.length === 0) {
        throw new Error("NOT_FOUND");
      }
      const oldStatus = existing.rows[0].status;

      const updRes = await client.query(
        `UPDATE insurance_enquiries
         SET status = $1,
             assigned_admin_notes = $2,
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [d.status, d.assignedAdminNotes, enquiryId]
      );

      await client.query(
        `INSERT INTO enquiry_status_history
          (enquiry_id, old_status, new_status, changed_by_user_id, remarks)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          enquiryId,
          oldStatus,
          d.status,
          admin.userId,
          d.remarks || `Status updated from ${oldStatus} to ${d.status} by Administrator.`,
        ]
      );

      return updRes.rows[0];
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_ENQUIRY_UPDATED",
      entityType: "insurance_enquiries",
      entityId: enquiryId,
      details: { newStatus: d.status },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ enquiry: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update enquiry." }, { status: 500 });
  }
}
