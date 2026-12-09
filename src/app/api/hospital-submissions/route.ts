import { NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { query } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { hospitalSubmissionSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { cleanPincode, cleanWhitespace } from "@/lib/text-normalize";

export async function GET() {
  try {
    const session = await requireAuth();
    const res = await query(
      `SELECT hs.*, h.provider_code AS published_provider_code
       FROM hospital_submissions hs
       LEFT JOIN hospitals h ON h.id = hs.published_hospital_id
       WHERE hs.submitted_by_user_id = $1
       ORDER BY hs.created_at DESC`,
      [session.userId]
    );
    return NextResponse.json({ items: res.rows });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/hospital-submissions GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to load submissions." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const ip = getClientIp(request);
    const rl = checkRateLimit(`hospital-submit:${session.userId}`, 20, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Submission rate limit exceeded. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = hospitalSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hospital submission details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const hospitalName = cleanWhitespace(d.hospitalName);
    const state = cleanWhitespace(d.state);
    const district = cleanWhitespace(d.district);
    const city = cleanWhitespace(d.city);
    const address = cleanWhitespace(d.address);
    const pincode = cleanPincode(d.pincode);
    const notes = cleanWhitespace(d.notes);

    // Check potential duplicates in existing hospitals and pending submissions
    const dupHospitals = await query<{
      provider_code: string;
      hospital_name: string;
      city: string;
    }>(
      `SELECT provider_code, hospital_name, city
       FROM hospitals
       WHERE is_active = TRUE
         AND LOWER(state) = LOWER($1)
         AND LOWER(district) = LOWER($2)
         AND (
           LOWER(hospital_name) = LOWER($3)
           OR LOWER(hospital_name) ILIKE LOWER($4)
         )
       LIMIT 3`,
      [state, district, hospitalName, `%${hospitalName.slice(0, 18)}%`]
    );

    const dupWarnings: string[] = [];
    if (dupHospitals.rows.length > 0) {
      dupWarnings.push(
        `Possible existing match(es): ${dupHospitals.rows
          .map((h) => `${h.hospital_name} (${h.provider_code}, ${h.city})`)
          .join("; ")}`
      );
    }

    const dupPending = await query<{ id: number; hospital_name: string }>(
      `SELECT id, hospital_name
       FROM hospital_submissions
       WHERE status = 'pending'
         AND LOWER(state) = LOWER($1)
         AND LOWER(district) = LOWER($2)
         AND LOWER(hospital_name) = LOWER($3)
       LIMIT 2`,
      [state, district, hospitalName]
    );
    if (dupPending.rows.length > 0) {
      dupWarnings.push(
        `Pending submission(s) with matching name in queue: #${dupPending.rows
          .map((p) => p.id)
          .join(", #")}`
      );
    }

    const duplicateWarning = dupWarnings.join(" | ");

    const insertRes = await query(
      `INSERT INTO hospital_submissions
        (submitted_by_user_id, hospital_name, state, district, city, address, pincode, notes, status, duplicate_warning)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)
       RETURNING *`,
      [
        session.userId,
        hospitalName,
        state,
        district,
        city,
        address,
        pincode,
        notes,
        duplicateWarning,
      ]
    );

    const submission = insertRes.rows[0];

    await recordAuditLog({
      actorUserId: session.userId,
      actorRole: session.role,
      action: "HOSPITAL_SUBMISSION_CREATED",
      entityType: "hospital_submissions",
      entityId: submission.id,
      details: { hospitalName, state, district, city, duplicateWarning },
      ipAddress: ip,
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/hospital-submissions POST] Error:", err);
    return NextResponse.json(
      { error: "Unable to submit new hospital." },
      { status: 500 }
    );
  }
}
