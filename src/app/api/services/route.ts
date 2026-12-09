import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const providersRes = await query(
      `SELECT id, slug, name, short_name, category, tagline, description, website_url, is_featured, sort_order
       FROM insurance_providers
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );

    const servicesRes = await query(
      `SELECT id, provider_id, slug, title, category, summary, description, assistance_points, disclaimer, sort_order
       FROM insurance_services
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );

    const providers = providersRes.rows.map((p) => ({
      ...p,
      services: servicesRes.rows.filter((s) => s.provider_id === p.id),
    }));

    return NextResponse.json({ providers });
  } catch (err) {
    console.error("[api/services GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to fetch insurance services." },
      { status: 500 }
    );
  }
}
