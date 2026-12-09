import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { cleanWhitespace, normalizeGeoKey, normalizeStateKey } from "@/lib/text-normalize";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const stateParam = cleanWhitespace(searchParams.get("state"));
    const districtParam = cleanWhitespace(searchParams.get("district"));

    // Always fetch active states from DB
    const statesRes = await query<{
      id: number;
      name: string;
      hospital_count: number;
    }>(
      `SELECT id, name, hospital_count
       FROM states
       WHERE hospital_count > 0
       ORDER BY LOWER(name) ASC`
    );

    let districts: { id: number; name: string; hospital_count: number }[] = [];
    let selectedStateId: number | null = null;

    if (stateParam) {
      const stateKey = normalizeStateKey(stateParam);
      const matchedState = statesRes.rows.find(
        (s) =>
          s.name.toLowerCase() === stateParam.toLowerCase() ||
          normalizeStateKey(s.name) === stateKey
      );
      if (matchedState) {
        selectedStateId = matchedState.id;
        const districtsRes = await query<{
          id: number;
          name: string;
          hospital_count: number;
        }>(
          `SELECT id, name, hospital_count
           FROM districts
           WHERE state_id = $1 AND hospital_count > 0
           ORDER BY LOWER(name) ASC`,
          [selectedStateId]
        );
        districts = districtsRes.rows;
      }
    }

    let cities: { id: number; name: string; hospital_count: number }[] = [];
    if (selectedStateId && districtParam) {
      const districtKey = normalizeGeoKey(districtParam);
      const matchedDistrict = districts.find(
        (d) => d.name.toLowerCase() === districtKey
      );
      if (matchedDistrict) {
        const citiesRes = await query<{
          id: number;
          name: string;
          hospital_count: number;
        }>(
          `SELECT id, name, hospital_count
           FROM cities
           WHERE district_id = $1 AND hospital_count > 0
           ORDER BY LOWER(name) ASC`,
          [matchedDistrict.id]
        );
        cities = citiesRes.rows;
      }
    }

    return NextResponse.json({
      states: statesRes.rows,
      districts,
      cities,
    });
  } catch (err) {
    console.error("[api/hospitals/filters GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to load hospital filter options." },
      { status: 500 }
    );
  }
}
