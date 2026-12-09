import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import pg from "pg";
import { loadEnvFiles } from "./load-env.mjs";

const require = createRequire(import.meta.url);
const XLSX = require("xlsx");

loadEnvFiles();

const { Pool } = pg;

const KNOWN_CANONICAL_STATES = {
  "andhra pradesh": "Andhra Pradesh",
  "arunachal pradesh": "Arunachal Pradesh",
  "assam": "Assam",
  "bihar": "Bihar",
  "chandigarh": "Chandigarh",
  "chhattisgarh": "Chhattisgarh",
  "chattisgarh": "Chhattisgarh",
  "delhi": "Delhi",
  "goa": "Goa",
  "gujarat": "Gujarat",
  "haryana": "Haryana",
  "himachal pradesh": "Himachal Pradesh",
  "jammu and kashmir": "Jammu and Kashmir",
  "jharkhand": "Jharkhand",
  "karnataka": "Karnataka",
  "kerala": "Kerala",
  "madhya pradesh": "Madhya Pradesh",
  "maharashtra": "Maharashtra",
  "manipur": "Manipur",
  "noida": "Noida",
  "odisha": "Odisha",
  "pondicherry": "Pondicherry",
  "puducherry": "Puducherry",
  "punjab": "Punjab",
  "rajasthan": "Rajasthan",
  "tamil nadu": "Tamil Nadu",
  "telangana": "Telangana",
  "tripura": "Tripura",
  "uttar pradesh": "Uttar Pradesh",
  "uttarakhand": "Uttarakhand",
  "west bengal": "West Bengal",
};

const LOWERCASE_CONNECTORS = new Set(["and", "of", "the", "in", "on", "at"]);

function cleanWhitespace(val) {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/\u00a0/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanPincode(val) {
  return cleanWhitespace(val).replace(/\s+/g, "");
}

function toDisplayName(val, isState = false) {
  const cleaned = cleanWhitespace(val);
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  if (isState && KNOWN_CANONICAL_STATES[lower]) {
    return KNOWN_CANONICAL_STATES[lower];
  }
  const isAllUpper = cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned);
  const isAllLower = cleaned === cleaned.toLowerCase() && /[a-z]/.test(cleaned);
  if (!isAllUpper && !isAllLower) return cleaned;
  return cleaned
    .split(" ")
    .map((word, idx) => {
      if (!word) return "";
      const lw = word.toLowerCase();
      if (idx > 0 && LOWERCASE_CONNECTORS.has(lw)) return lw;
      if (word.startsWith("(") && word.length > 1) {
        return "(" + word.slice(1).charAt(0).toUpperCase() + word.slice(2).toLowerCase();
      }
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    })
    .join(" ");
}

function pickBetterCase(existing, candidate) {
  if (!existing) return candidate;
  const exUpper = existing === existing.toUpperCase() && /[A-Z]/.test(existing);
  const candUpper = candidate === candidate.toUpperCase() && /[A-Z]/.test(candidate);
  if (exUpper && !candUpper) return candidate;
  return existing;
}

async function main() {
  const excelPath = path.resolve(
    process.cwd(),
    process.env.EXCEL_SOURCE_PATH ||
      "./data/PAN India Network Hospitals_12.09.26.xlsx"
  );
  if (!fs.existsSync(excelPath)) {
    throw new Error(`Excel file not found at: ${excelPath}`);
  }

  console.log(`[import] Reading workbook: ${excelPath}`);
  const workbook = XLSX.readFile(excelPath, { cellText: true, cellDates: false });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  if (rows.length < 2) {
    throw new Error("Excel sheet contains no hospital data rows.");
  }

  // Header mapping
  const headers = rows[0].map((h) => cleanWhitespace(h).toLowerCase());
  const colIdx = {
    sNo: headers.findIndex((h) => h.includes("s.no") || h === "sno"),
    providerCode: headers.findIndex((h) => h.includes("provider")),
    hospitalName: headers.findIndex((h) => h.includes("name of the hospital") || h.includes("hospital")),
    address: headers.findIndex((h) => h.includes("address")),
    city: headers.findIndex((h) => h === "city" || h.includes("city")),
    pincode: headers.findIndex((h) => h.includes("pincode") || h.includes("pin")),
    district: headers.findIndex((h) => h.includes("district")),
    state: headers.findIndex((h) => h.includes("state")),
  };

  if (colIdx.providerCode === -1 || colIdx.hospitalName === -1 || colIdx.state === -1) {
    throw new Error(`Unexpected Excel headers: ${JSON.stringify(rows[0])}`);
  }

  const parsedRecords = [];
  const stateMap = new Map(); // stateKey -> { display, districts: Map<distKey, { display, cities: Map<cityKey, { display }> }> }

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const providerCode = cleanWhitespace(r[colIdx.providerCode]);
    const hospitalName = cleanWhitespace(r[colIdx.hospitalName]);
    if (!providerCode || !hospitalName) continue;

    const sNoRaw = cleanWhitespace(r[colIdx.sNo]);
    const sNo = sNoRaw ? Number.parseInt(sNoRaw, 10) : i;
    const address = cleanWhitespace(r[colIdx.address]);
    const rawCity = cleanWhitespace(r[colIdx.city]);
    const rawDistrict = cleanWhitespace(r[colIdx.district]);
    const rawState = cleanWhitespace(r[colIdx.state]);
    const pincode = cleanPincode(r[colIdx.pincode]);

    const stateDisplayCandidate = toDisplayName(rawState, true) || "Unspecified";
    const stateKeyRaw = stateDisplayCandidate.toLowerCase();
    const stateKey = stateKeyRaw === "chattisgarh" ? "chhattisgarh" : stateKeyRaw;

    const districtDisplayCandidate = toDisplayName(rawDistrict, false) || "Unspecified";
    const districtKey = districtDisplayCandidate.toLowerCase();

    const cityDisplayCandidate = toDisplayName(rawCity, false) || "Unspecified";
    const cityKey = cityDisplayCandidate.toLowerCase();

    if (!stateMap.has(stateKey)) {
      stateMap.set(stateKey, { display: stateDisplayCandidate, districts: new Map() });
    } else {
      const sEntry = stateMap.get(stateKey);
      sEntry.display = pickBetterCase(sEntry.display, stateDisplayCandidate);
    }

    const sEntry = stateMap.get(stateKey);
    if (!sEntry.districts.has(districtKey)) {
      sEntry.districts.set(districtKey, {
        display: districtDisplayCandidate,
        cities: new Map(),
      });
    } else {
      const dEntry = sEntry.districts.get(districtKey);
      dEntry.display = pickBetterCase(dEntry.display, districtDisplayCandidate);
    }

    const dEntry = sEntry.districts.get(districtKey);
    if (!dEntry.cities.has(cityKey)) {
      dEntry.cities.set(cityKey, { display: cityDisplayCandidate });
    } else {
      const cEntry = dEntry.cities.get(cityKey);
      cEntry.display = pickBetterCase(cEntry.display, cityDisplayCandidate);
    }

    parsedRecords.push({
      sNo: Number.isFinite(sNo) ? sNo : i,
      providerCode,
      hospitalName,
      address,
      pincode,
      rawCity,
      rawDistrict,
      rawState,
      stateKey,
      districtKey,
      cityKey,
    });
  }

  console.log(
    `[import] Parsed ${parsedRecords.length} hospital rows across ${stateMap.size} normalized states.`
  );

  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@127.0.0.1:5433/postgres";
  const useSsl =
    process.env.DATABASE_SSL === "true" ||
    connectionString.includes(".proxy.rlwy.net");
  const pool = new Pool({
    connectionString,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Upsert states, districts, cities and map IDs in memory
    const stateIdByKey = new Map();
    const districtIdByKey = new Map();
    const cityIdByKey = new Map();

    for (const [stateKey, sEntry] of stateMap.entries()) {
      const res = await client.query(
        `INSERT INTO states (name, normalized_name, hospital_count)
         VALUES ($1, $2, 0)
         ON CONFLICT (normalized_name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [sEntry.display, stateKey]
      );
      const stateId = res.rows[0].id;
      stateIdByKey.set(stateKey, { id: stateId, name: sEntry.display });

      for (const [districtKey, dEntry] of sEntry.districts.entries()) {
        const dRes = await client.query(
          `INSERT INTO districts (state_id, name, normalized_name, hospital_count)
           VALUES ($1, $2, $3, 0)
           ON CONFLICT (state_id, normalized_name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [stateId, dEntry.display, districtKey]
        );
        const districtId = dRes.rows[0].id;
        districtIdByKey.set(`${stateKey}::${districtKey}`, {
          id: districtId,
          name: dEntry.display,
        });

        for (const [cityKey, cEntry] of dEntry.cities.entries()) {
          const cRes = await client.query(
            `INSERT INTO cities (state_id, district_id, name, normalized_name, hospital_count)
             VALUES ($1, $2, $3, $4, 0)
             ON CONFLICT (district_id, normalized_name) DO UPDATE SET name = EXCLUDED.name
             RETURNING id`,
            [stateId, districtId, cEntry.display, cityKey]
          );
          cityIdByKey.set(`${stateKey}::${districtKey}::${cityKey}`, {
            id: cRes.rows[0].id,
            name: cEntry.display,
          });
        }
      }
    }

    // 2. Batch upsert all hospital rows (chunks of 400 rows)
    const BATCH_SIZE = 400;
    let importedCount = 0;

    for (let start = 0; start < parsedRecords.length; start += BATCH_SIZE) {
      const batch = parsedRecords.slice(start, start + BATCH_SIZE);
      const values = [];
      const placeholders = [];

      batch.forEach((rec, idx) => {
        const sObj = stateIdByKey.get(rec.stateKey);
        const dObj = districtIdByKey.get(`${rec.stateKey}::${rec.districtKey}`);
        const cObj = cityIdByKey.get(
          `${rec.stateKey}::${rec.districtKey}::${rec.cityKey}`
        );
        const base = idx * 14;
        placeholders.push(
          `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14}, 'excel_import', TRUE)`
        );
        values.push(
          rec.sNo,
          rec.providerCode,
          rec.hospitalName,
          rec.address,
          cObj.name,
          rec.pincode,
          dObj.name,
          sObj.name,
          rec.rawCity,
          rec.rawDistrict,
          rec.rawState,
          sObj.id,
          dObj.id,
          cObj.id
        );
      });

      await client.query(
        `INSERT INTO hospitals (
          s_no, provider_code, hospital_name, address, city, pincode, district, state,
          raw_city, raw_district, raw_state, state_id, district_id, city_id, source, is_active
        )
        VALUES ${placeholders.join(",\n")}
        ON CONFLICT (provider_code) DO UPDATE SET
          s_no = EXCLUDED.s_no,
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
        values
      );

      importedCount += batch.length;
      if (importedCount % 2000 === 0 || importedCount === parsedRecords.length) {
        console.log(`[import] Upserted ${importedCount} / ${parsedRecords.length} hospitals...`);
      }
    }

    // 3. Recompute geographic hospital counts
    await client.query(`
      UPDATE cities c SET hospital_count = sub.cnt
      FROM (SELECT city_id, COUNT(*)::int AS cnt FROM hospitals WHERE is_active = TRUE GROUP BY city_id) sub
      WHERE c.id = sub.city_id;
    `);
    await client.query(`
      UPDATE districts d SET hospital_count = sub.cnt
      FROM (SELECT district_id, COUNT(*)::int AS cnt FROM hospitals WHERE is_active = TRUE GROUP BY district_id) sub
      WHERE d.id = sub.district_id;
    `);
    await client.query(`
      UPDATE states s SET hospital_count = sub.cnt
      FROM (SELECT state_id, COUNT(*)::int AS cnt FROM hospitals WHERE is_active = TRUE GROUP BY state_id) sub
      WHERE s.id = sub.state_id;
    `);

    await client.query("COMMIT");

    const stats = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM hospitals WHERE is_active = TRUE) AS total_hospitals,
        (SELECT COUNT(*)::int FROM states WHERE hospital_count > 0) AS total_states,
        (SELECT COUNT(*)::int FROM districts WHERE hospital_count > 0) AS total_districts,
        (SELECT COUNT(*)::int FROM cities WHERE hospital_count > 0) AS total_cities
    `);
    console.log("[import] Complete DB Summary:", stats.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[import] Failed:", err);
  process.exit(1);
});
