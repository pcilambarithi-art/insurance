import { NextResponse } from "next/server";
import { AuthError, getSession, requireAuth } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { enquiryCreateSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const session = await requireAuth();
    const res = await query(
      `SELECT e.*,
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
    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/enquiries GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to load enquiries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`enquiry:${ip}`, 25, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries submitted recently. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const session = await getSession();
    const body = await request.json();
    const parsed = enquiryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry form details" },
        { status: 400 }
      );
    }

    const d = parsed.data;

    const enquiry = await withTransaction(async (client) => {
      const insertRes = await client.query(
        `INSERT INTO insurance_enquiries
          (user_id, service_id, provider_name, service_name, customer_name, phone, email, city, subject, message, calculator_snapshot, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, 'new')
         RETURNING *`,
        [
          session?.userId ?? null,
          d.serviceId ?? null,
          d.providerName,
          d.serviceName,
          d.customerName,
          d.phone,
          d.email.toLowerCase(),
          d.city,
          d.subject || d.serviceName,
          d.message,
          d.calculatorSnapshot ? JSON.stringify(d.calculatorSnapshot) : null,
        ]
      );
      const row = insertRes.rows[0];

      await client.query(
        `INSERT INTO enquiry_status_history
          (enquiry_id, old_status, new_status, changed_by_user_id, remarks)
         VALUES ($1, NULL, 'new', $2, $3)`,
        [row.id, session?.userId ?? null, "Enquiry submitted via Galaxy Insurance portal"]
      );

      return row;
    });

    await recordAuditLog({
      actorUserId: session?.userId ?? null,
      actorRole: session?.role ?? "guest",
      action: "ENQUIRY_SUBMITTED",
      entityType: "insurance_enquiries",
      entityId: enquiry.id,
      details: { providerName: d.providerName, serviceName: d.serviceName },
      ipAddress: ip,
    });

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err) {
    console.error("[api/enquiries POST] Error:", err);
    return NextResponse.json(
      { error: "Unable to submit enquiry right now." },
      { status: 500 }
    );
  }
}
