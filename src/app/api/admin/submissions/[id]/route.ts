import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { adminSubmissionReviewSchema } from "@/lib/validation";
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
    const submissionId = Number.parseInt(id, 10);
    if (!Number.isFinite(submissionId)) {
      return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = adminSubmissionReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const hospitalName = cleanWhitespace(d.hospitalName);
    const rawState = cleanWhitespace(d.state);
    const rawDistrict = cleanWhitespace(d.district);
    const rawCity = cleanWhitespace(d.city);
    const address = cleanWhitespace(d.address);
    const pincode = cleanPincode(d.pincode);
    const reviewNotes = cleanWhitespace(d.reviewNotes);

    const outcome = await withTransaction(async (client) => {
      const subRes = await client.query(
        "SELECT * FROM hospital_submissions WHERE id = $1 FOR UPDATE",
        [submissionId]
      );
      if (subRes.rows.length === 0) {
        throw new Error("NOT_FOUND");
      }
      const sub = subRes.rows[0];
      if (sub.status !== "pending") {
        throw new Error("ALREADY_REVIEWED");
      }

      if (d.action === "reject") {
        const upd = await client.query(
          `UPDATE hospital_submissions
           SET hospital_name = $1,
               state = $2,
               district = $3,
               city = $4,
               address = $5,
               pincode = $6,
               status = 'rejected',
               reviewed_by_user_id = $7,
               review_notes = $8,
               reviewed_at = NOW(),
               updated_at = NOW()
           WHERE id = $9
           RETURNING *`,
          [
            hospitalName,
            rawState,
            rawDistrict,
            rawCity,
            address,
            pincode,
            admin.userId,
            reviewNotes || "Submission declined after verification.",
            submissionId,
          ]
        );
        return { submission: upd.rows[0], hospital: null };
      }

      // Approve & publish into main hospitals table
      const providerCode =
        cleanWhitespace(d.providerCode) ||
        `GAL-${String(submissionId).padStart(5, "0")}`;

      const dupCodeRes = await client.query(
        "SELECT id FROM hospitals WHERE LOWER(provider_code) = LOWER($1)",
        [providerCode]
      );
      if (dupCodeRes.rows.length > 0) {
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

      const hospRes = await client.query(
        `INSERT INTO hospitals
          (s_no, provider_code, hospital_name, address, city, pincode, district, state,
           raw_city, raw_district, raw_state, state_id, district_id, city_id, source, submission_id, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'customer_submission', $15, TRUE)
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
          submissionId,
        ]
      );
      const publishedHospital = hospRes.rows[0];

      await recomputeGeoCounts(client);

      const upd = await client.query(
        `UPDATE hospital_submissions
         SET hospital_name = $1,
             state = $2,
             district = $3,
             city = $4,
             address = $5,
             pincode = $6,
             status = 'approved',
             reviewed_by_user_id = $7,
             review_notes = $8,
             published_hospital_id = $9,
             reviewed_at = NOW(),
             updated_at = NOW()
         WHERE id = $10
         RETURNING *`,
        [
          hospitalName,
          geo.stateName,
          geo.districtName,
          geo.cityName,
          address,
          pincode,
          admin.userId,
          reviewNotes || "Verified and published to Galaxy PAN India Hospital Directory.",
          publishedHospital.id,
          submissionId,
        ]
      );

      return { submission: upd.rows[0], hospital: publishedHospital };
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action:
        d.action === "approve"
          ? "HOSPITAL_SUBMISSION_APPROVED"
          : "HOSPITAL_SUBMISSION_REJECTED",
      entityType: "hospital_submissions",
      entityId: submissionId,
      details: {
        action: d.action,
        publishedHospitalId: outcome.hospital?.id ?? null,
        providerCode: outcome.hospital?.provider_code ?? null,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(outcome);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }
    if (err instanceof Error && err.message === "ALREADY_REVIEWED") {
      return NextResponse.json(
        { error: "This submission has already been reviewed." },
        { status: 409 }
      );
    }
    if (err instanceof Error && err.message === "DUPLICATE_CODE") {
      return NextResponse.json(
        { error: "The specified Provider Code is already assigned to another hospital." },
        { status: 409 }
      );
    }
    console.error("[api/admin/submissions/[id] PATCH] Error:", err);
    return NextResponse.json(
      { error: "Failed to review hospital submission." },
      { status: 500 }
    );
  }
}
