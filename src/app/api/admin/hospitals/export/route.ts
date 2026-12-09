import { NextResponse } from "next/server";
import { XLSX } from "@/lib/xlsx-node";
import { AuthError, requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { cleanWhitespace } from "@/lib/text-normalize";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    const { searchParams } = new URL(request.url);
    const state = cleanWhitespace(searchParams.get("state"));
    const district = cleanWhitespace(searchParams.get("district"));
    const city = cleanWhitespace(searchParams.get("city"));
    const q = cleanWhitespace(searchParams.get("q"));
    const format = searchParams.get("format") === "csv" ? "csv" : "xlsx";

    const conditions: string[] = ["is_active = TRUE"];
    const params: unknown[] = [];
    if (state) {
      params.push(state.toLowerCase());
      conditions.push(`LOWER(state) = $${params.length}`);
    }
    if (district) {
      params.push(district.toLowerCase());
      conditions.push(`LOWER(district) = $${params.length}`);
    }
    if (city) {
      params.push(city.toLowerCase());
      conditions.push(`LOWER(city) = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      conditions.push(
        `(hospital_name ILIKE $${idx} OR provider_code ILIKE $${idx} OR city ILIKE $${idx} OR district ILIKE $${idx} OR state ILIKE $${idx} OR pincode ILIKE $${idx})`
      );
    }

    const res = await query(
      `SELECT s_no, provider_code, hospital_name, address, city, pincode, district, state
       FROM hospitals
       WHERE ${conditions.join(" AND ")}
       ORDER BY s_no ASC NULLS LAST, id ASC`,
      params
    );

    const exportRows = res.rows.map((r, idx) => ({
      "S.No": r.s_no ?? idx + 1,
      "Provider Code": r.provider_code,
      "Name of the Hospital": r.hospital_name,
      Address: r.address,
      City: r.city,
      Pincode: r.pincode,
      District: r.district,
      State: r.state,
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportRows);
    XLSX.utils.book_append_sheet(wb, ws, "Network Hospitals");

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_HOSPITAL_EXPORT",
      entityType: "hospitals",
      details: { format, exportedCount: exportRows.length, state, district, city },
      ipAddress: getClientIp(request),
    });

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(ws);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="galaxy-network-hospitals.csv"',
        },
      });
    }

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="galaxy-network-hospitals.xlsx"',
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/hospitals/export GET] Error:", err);
    return NextResponse.json({ error: "Failed to export hospitals." }, { status: 500 });
  }
}
