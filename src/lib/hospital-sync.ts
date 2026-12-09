import { PoolClient } from "pg";
import {
  cleanWhitespace,
  normalizeGeoKey,
  normalizeStateKey,
  toDisplayGeoName,
} from "./text-normalize";

export interface HierarchyResolution {
  stateName: string;
  districtName: string;
  cityName: string;
  stateId: number;
  districtId: number;
  cityId: number;
}

export async function ensureHierarchyIds(
  client: PoolClient,
  input: { state: string; district: string; city: string }
): Promise<HierarchyResolution> {
  const stateName = toDisplayGeoName(input.state) || "Unspecified";
  const stateKey = normalizeStateKey(stateName);

  const stateRes = await client.query<{ id: number; name: string }>(
    `INSERT INTO states (name, normalized_name, hospital_count)
     VALUES ($1, $2, 0)
     ON CONFLICT (normalized_name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, name`,
    [stateName, stateKey]
  );
  const stateId = stateRes.rows[0].id;
  const canonicalStateName = stateRes.rows[0].name;

  const districtName = toDisplayGeoName(input.district) || "Unspecified";
  const districtKey = normalizeGeoKey(districtName);

  const districtRes = await client.query<{ id: number; name: string }>(
    `INSERT INTO districts (state_id, name, normalized_name, hospital_count)
     VALUES ($1, $2, $3, 0)
     ON CONFLICT (state_id, normalized_name) DO UPDATE SET
       name = CASE
         WHEN districts.name = UPPER(districts.name) AND EXCLUDED.name <> UPPER(EXCLUDED.name)
         THEN EXCLUDED.name
         ELSE districts.name
       END
     RETURNING id, name`,
    [stateId, districtName, districtKey]
  );
  const districtId = districtRes.rows[0].id;
  const canonicalDistrictName = districtRes.rows[0].name;

  const cityName = toDisplayGeoName(input.city) || "Unspecified";
  const cityKey = normalizeGeoKey(cityName);

  const cityRes = await client.query<{ id: number; name: string }>(
    `INSERT INTO cities (state_id, district_id, name, normalized_name, hospital_count)
     VALUES ($1, $2, $3, $4, 0)
     ON CONFLICT (district_id, normalized_name) DO UPDATE SET
       name = CASE
         WHEN cities.name = UPPER(cities.name) AND EXCLUDED.name <> UPPER(EXCLUDED.name)
         THEN EXCLUDED.name
         ELSE cities.name
       END
     RETURNING id, name`,
    [stateId, districtId, cityName, cityKey]
  );
  const cityId = cityRes.rows[0].id;
  const canonicalCityName = cityRes.rows[0].name;

  return {
    stateName: canonicalStateName,
    districtName: canonicalDistrictName,
    cityName: canonicalCityName,
    stateId,
    districtId,
    cityId,
  };
}

export async function recomputeGeoCounts(client: PoolClient): Promise<void> {
  await client.query(`
    UPDATE cities c
    SET hospital_count = COALESCE(sub.cnt, 0)
    FROM (
      SELECT city_id, COUNT(*)::int AS cnt
      FROM hospitals
      WHERE is_active = TRUE AND city_id IS NOT NULL
      GROUP BY city_id
    ) sub
    WHERE c.id = sub.city_id;
  `);

  await client.query(`
    UPDATE cities
    SET hospital_count = 0
    WHERE id NOT IN (
      SELECT DISTINCT city_id FROM hospitals WHERE is_active = TRUE AND city_id IS NOT NULL
    );
  `);

  await client.query(`
    UPDATE districts d
    SET hospital_count = COALESCE(sub.cnt, 0)
    FROM (
      SELECT district_id, COUNT(*)::int AS cnt
      FROM hospitals
      WHERE is_active = TRUE AND district_id IS NOT NULL
      GROUP BY district_id
    ) sub
    WHERE d.id = sub.district_id;
  `);

  await client.query(`
    UPDATE districts
    SET hospital_count = 0
    WHERE id NOT IN (
      SELECT DISTINCT district_id FROM hospitals WHERE is_active = TRUE AND district_id IS NOT NULL
    );
  `);

  await client.query(`
    UPDATE states s
    SET hospital_count = COALESCE(sub.cnt, 0)
    FROM (
      SELECT state_id, COUNT(*)::int AS cnt
      FROM hospitals
      WHERE is_active = TRUE AND state_id IS NOT NULL
      GROUP BY state_id
    ) sub
    WHERE s.id = sub.state_id;
  `);

  await client.query(`
    UPDATE states
    SET hospital_count = 0
    WHERE id NOT IN (
      SELECT DISTINCT state_id FROM hospitals WHERE is_active = TRUE AND state_id IS NOT NULL
    );
  `);
}

export function normalizeHospitalText(value: unknown): string {
  return cleanWhitespace(value);
}
