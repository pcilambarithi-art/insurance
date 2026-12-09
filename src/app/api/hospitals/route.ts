import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { cleanWhitespace } from "@/lib/text-normalize";

const SORT_MAP: Record<string, string> = {
  sno_asc: "h.s_no ASC NULLS LAST, h.id ASC",
  name_asc: "LOWER(h.hospital_name) ASC, h.id ASC",
  name_desc: "LOWER(h.hospital_name) DESC, h.id ASC",
  code_asc: "LOWER(h.provider_code) ASC, h.id ASC",
  city_asc: "LOWER(h.city) ASC, LOWER(h.hospital_name) ASC",
  state_asc: "LOWER(h.state) ASC, LOWER(h.district) ASC, LOWER(h.city) ASC",
};

export async function GET(request: Request) {
  const startedAt = Date.now();
  try {
    const { searchParams } = new URL(request.url);
    const state = cleanWhitespace(searchParams.get("state"));
    const district = cleanWhitespace(searchParams.get("district"));
    const city = cleanWhitespace(searchParams.get("city"));
    const q = cleanWhitespace(searchParams.get("q"));
    const pincode = cleanWhitespace(searchParams.get("pincode")).replace(/\s+/g, "");
    const sortKey = searchParams.get("sort") || "name_asc";
    const orderBy = SORT_MAP[sortKey] || SORT_MAP.name_asc;

    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("pageSize") || "24", 10) || 24)
    );
    const offset = (page - 1) * pageSize;

    const conditions: string[] = ["h.is_active = TRUE"];
    const params: unknown[] = [];

    if (state) {
      params.push(state.toLowerCase());
      const idx = params.length;
      conditions.push(
        `(LOWER(h.state) = $${idx} OR h.state_id IN (SELECT id FROM states WHERE normalized_name = $${idx}))`
      );
    }

    if (district) {
      params.push(district.toLowerCase());
      const idx = params.length;
      conditions.push(`LOWER(h.district) = $${idx}`);
    }

    if (city) {
      params.push(city.toLowerCase());
      const idx = params.length;
      conditions.push(`LOWER(h.city) = $${idx}`);
    }

    if (pincode) {
      params.push(`%${pincode}%`);
      conditions.push(`REPLACE(h.pincode, ' ', '') ILIKE $${params.length}`);
    }

    if (q) {
      params.push(`%${q}%`);
      const qIdx = params.length;
      const qNoSpace = q.replace(/\s+/g, "");
      params.push(`%${qNoSpace}%`);
      const qPinIdx = params.length;
      conditions.push(`(
        h.hospital_name ILIKE $${qIdx}
        OR h.provider_code ILIKE $${qIdx}
        OR h.state ILIKE $${qIdx}
        OR h.raw_state ILIKE $${qIdx}
        OR h.district ILIKE $${qIdx}
        OR h.raw_district ILIKE $${qIdx}
        OR h.city ILIKE $${qIdx}
        OR h.raw_city ILIKE $${qIdx}
        OR REPLACE(h.pincode, ' ', '') ILIKE $${qPinIdx}
        OR h.address ILIKE $${qIdx}
      )`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const countRes = await query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM hospitals h ${whereClause}`,
      params
    );
    const totalCount = countRes.rows[0]?.total ?? 0;

    const dataParams = [...params, pageSize, offset];
    const itemsRes = await query(
      `SELECT h.id, h.s_no, h.provider_code, h.hospital_name, h.address,
              h.city, h.pincode, h.district, h.state, h.source
       FROM hospitals h
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      dataParams
    );

    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const queryTimeMs = Date.now() - startedAt;

    return NextResponse.json({
      items: itemsRes.rows,
      totalCount,
      page,
      pageSize,
      totalPages,
      queryTimeMs,
    });
  } catch (err) {
    console.error("[api/hospitals GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to search network hospitals." },
      { status: 500 }
    );
  }
}
