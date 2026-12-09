import React from "react";
import { Building2 } from "lucide-react";
import { query } from "@/lib/db";
import { HospitalFinderClient, HospitalRecord } from "@/components/HospitalFinderClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "PAN India Network Hospital Finder",
  description:
    "Search 10,891+ Indian network hospitals by State, District, City/Place, Provider Code, Name, or Pincode.",
};

export default async function HospitalsPage() {
  let states: { id: number; name: string; hospital_count: number }[] = [];
  let items: HospitalRecord[] = [];
  let totalCount = 0;

  try {
    const statesRes = await query<{
      id: number;
      name: string;
      hospital_count: number;
    }>(
      "SELECT id, name, hospital_count FROM states WHERE hospital_count > 0 ORDER BY LOWER(name) ASC"
    );
    states = statesRes.rows;

    const countRes = await query<{ total: number }>(
      "SELECT COUNT(*)::int AS total FROM hospitals WHERE is_active = TRUE"
    );
    totalCount = countRes.rows[0]?.total ?? 0;

    const itemsRes = await query<HospitalRecord>(
      `SELECT id, s_no, provider_code, hospital_name, address, city, pincode, district, state, source
       FROM hospitals
       WHERE is_active = TRUE
       ORDER BY LOWER(hospital_name) ASC, id ASC
       LIMIT 24`
    );
    items = itemsRes.rows;
  } catch (err) {
    console.error("[HospitalsPage] Failed to pre-load hospital data:", err);
  }

  return (
    <div className="animate-fade-up">
      <section className="bg-navy-architecture text-white py-10 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Building2 className="w-4 h-4" />
              PAN India Directory Search
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold">
              PAN India Network Hospital Finder
            </h1>
            <p className="text-sm text-slate-200 max-w-2xl">
              Search {totalCount.toLocaleString("en-IN")} database-indexed hospital
              branches using cascading State &rarr; District &rarr; Place / City
              dropdowns or direct keyword and pincode lookup.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 border border-[#D4AF37]/40 px-5 py-3.5 text-center shrink-0">
            <div className="text-2xl font-bold text-[#D4AF37]">
              {totalCount.toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] uppercase tracking-wider text-slate-200">
              Active Directory Hospitals
            </div>
          </div>
        </div>
      </section>

      <HospitalFinderClient
        initialStates={states}
        initialItems={items}
        initialTotalCount={totalCount}
      />
    </div>
  );
}
