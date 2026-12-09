import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await query<{ hospitals: number }>(
      "SELECT COUNT(*)::int AS hospitals FROM hospitals WHERE is_active = TRUE"
    );
    return NextResponse.json({
      status: "ok",
      service: "GALAXY INSURANCE",
      hospitals: res.rows[0]?.hospitals ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message: err instanceof Error ? err.message : "Database unavailable",
      },
      { status: 500 }
    );
  }
}
