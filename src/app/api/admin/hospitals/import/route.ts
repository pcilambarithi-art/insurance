import { NextResponse } from "next/server";
import { XLSX } from "@/lib/xlsx-node";
import { AuthError, requireAdmin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { ensureHierarchyIds, recomputeGeoCounts } from "@/lib/hospital-sync";
import { cleanPincode, cleanWhitespace } from "@/lib/text-normalize";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXT = [".xlsx", ".xls", ".csv"];

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload an Excel (.xlsx/.xls) or CSV file." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    if (!ALLOWED_EXT.some((ext) => lowerName.endsWith(ext))) {
      return NextResponse.json(
        { error: "Unsupported file format. Upload .xlsx, .xls, or .csv only." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File must be non-empty and under 20 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer", cellText: true });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: "Workbook has no sheets." }, { status: 400 });
    }

    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
      header: 1,
      defval: "",
    });
    if (rows.length < 2) {
      return NextResponse.json({ error: "No hospital rows found in file." }, { status: 400 });
    }

    const headers = (rows[0] || []).map((h) => cleanWhitespace(h).toLowerCase());
    const colIdx = {
      sNo: headers.findIndex((h) => h.includes("s.no") || h === "sno"),
      providerCode: headers.findIndex((h) => h.includes("provider")),
      hospitalName: headers.findIndex((h) => h.includes("hospital") || h === "name"),
      address: headers.findIndex((h) => h.includes("address")),
      city: headers.findIndex((h) => h === "city" || h.includes("city") || h.includes("place")),
      pincode: headers.findIndex((h) => h.includes("pincode") || h.includes("pin")),
      district: headers.findIndex((h) => h.includes("district")),
      state: headers.findIndex((h) => h.includes("state")),
    };

    if (colIdx.providerCode === -1 || colIdx.hospitalName === -1 || colIdx.state === -1) {
      return NextResponse.json(
        {
          error:
            "Missing required columns. File must include Provider Code, Name of the Hospital, and State.",
        },
        { status: 400 }
      );
    }

    let upserted = 0;
    let skipped = 0;

    await withTransaction(async (client) => {
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i] || [];
        const providerCode = cleanWhitespace(r[colIdx.providerCode]);
        const hospitalName = cleanWhitespace(r[colIdx.hospitalName]);
        const rawState = cleanWhitespace(r[colIdx.state]);
        if (!providerCode || !hospitalName || !rawState) {
          skipped++;
          continue;
        }

        const rawDistrict = cleanWhitespace(r[colIdx.district]) || rawState;
        const rawCity = cleanWhitespace(r[colIdx.city]) || rawDistrict;
        const address = cleanWhitespace(r[colIdx.address]);
        const pincode = cleanPincode(r[colIdx.pincode]);
        const sNoRaw = colIdx.sNo >= 0 ? cleanWhitespace(r[colIdx.sNo]) : "";
        const sNo = sNoRaw ? Number.parseInt(sNoRaw, 10) : i;

        const geo = await ensureHierarchyIds(client, {
          state: rawState,
          district: rawDistrict,
          city: rawCity,
        });

        await client.query(
          `INSERT INTO hospitals
            (s_no, provider_code, hospital_name, address, city, pincode, district, state,
             raw_city, raw_district, raw_state, state_id, district_id, city_id, source, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'admin_excel_import', TRUE)
           ON CONFLICT (provider_code) DO UPDATE SET
             hospital_name = EXCLUDED.hospital_name,
             address = EXCLUDED.address,
             city = EXCLUDED.city,
             pincode = EXCLUDED.pincode,
             district = EXCLUDED.district,
             state = EXCLUDED.state,
             raw_city = EXCLUDED.raw_city,
             raw_district = EXCLUDED.raw_district,
             raw_state = EXCLUDED.raw_state,
             state_id = EXCLUDED.state_id,
             district_id = EXCLUDED.district_id,
             city_id = EXCLUDED.city_id,
             is_active = TRUE,
             updated_at = NOW()`,
          [
            Number.isFinite(sNo) ? sNo : i,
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
          ]
        );
        upserted++;
      }

      await recomputeGeoCounts(client);
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      actorRole: admin.role,
      action: "ADMIN_EXCEL_IMPORT",
      entityType: "hospitals",
      details: { filename: file.name, upserted, skipped },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, upserted, skipped, filename: file.name });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/hospitals/import POST] Error:", err);
    return NextResponse.json({ error: "Failed to import hospital workbook." }, { status: 500 });
  }
}
