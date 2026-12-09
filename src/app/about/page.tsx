import React from "react";
import Link from "next/link";
import { ShieldCheck, Building2, Calculator, Users, FileText, ArrowRight } from "lucide-react";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About Galaxy Insurance",
  description:
    "Learn how Galaxy Insurance supports Indian policyholders with LIC and Oriental Insurance guidance, transparent calculations, and PAN India network hospital lookup.",
};

export default async function AboutPage() {
  let counts = { hospitals: 10891, states: 28, districts: 606, cities: 1799 };
  try {
    const res = await query<{
      hospitals: number;
      states: number;
      districts: number;
      cities: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::int FROM hospitals WHERE is_active = TRUE) AS hospitals,
        (SELECT COUNT(*)::int FROM states WHERE hospital_count > 0) AS states,
        (SELECT COUNT(*)::int FROM districts WHERE hospital_count > 0) AS districts,
        (SELECT COUNT(*)::int FROM cities WHERE hospital_count > 0) AS cities
    `);
    if (res.rows[0]) counts = res.rows[0];
  } catch {}

  return (
    <div className="animate-fade-up">
      <section className="bg-navy-architecture text-white py-14 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            About Galaxy Insurance
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold max-w-3xl">
            Dependable Insurance Guidance &amp; PAN India Hospital Reference Under One Roof
          </h1>
          <p className="text-slate-200 max-w-2xl text-sm sm:text-base leading-relaxed">
            Galaxy Insurance operates as a dedicated insurance services and
            customer assistance desk across India, focused on clear communication,
            accurate financial illustrations, and responsive post-policy support.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <ShieldCheck className="w-8 h-8 text-[#C69738]" />
            <h2 className="text-lg font-bold text-[#0B1B36]">
              Factual Advisory &amp; Documentation
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We assist families and individuals in comparing LIC life assurance
              plans and Oriental Insurance general/health/motor offerings without
              exaggerated benefit claims or hidden terms.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <Calculator className="w-8 h-8 text-[#C69738]" />
            <h2 className="text-lg font-bold text-[#0B1B36]">
              Transparent Estimation Tools
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Our integrated LIC Premium Calculator computes tabular premiums, High
              Sum Assured rebates, modal adjustments, and indicative bonus maturity
              figures so customers can prepare calmly before requesting a formal proposal.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <Building2 className="w-8 h-8 text-[#C69738]" />
            <h2 className="text-lg font-bold text-[#0B1B36]">
              PAN India Network Hospital Directory
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Backed by a relational PostgreSQL directory of{" "}
              {counts.hospitals.toLocaleString("en-IN")} hospital branches across{" "}
              {counts.states} states, {counts.districts} districts, and{" "}
              {counts.cities.toLocaleString("en-IN")} cities and towns.
            </p>
          </div>
        </div>

        <div className="bg-[#FDF8EC] border border-[#C69738]/40 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9A7223]">
              <FileText className="w-4 h-4" />
              Transparency Commitment
            </div>
            <h3 className="text-xl font-bold text-[#0B1B36]">
              What Galaxy Insurance Promises — And What Remains With Your Insurer
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              Galaxy Insurance provides information, estimation, enquiry routing,
              renewal reminders, and paperwork assistance. Final underwriting,
              policy issuance, bonus declarations, claim admissibility, and cashless
              hospital empanelment are decided exclusively by LIC, Oriental Insurance,
              and their appointed TPAs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B1B36] text-white text-sm font-semibold hover:bg-[#13294B]"
            >
              Explore Services
              <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-300 text-[#0B1B36] text-sm font-semibold hover:bg-slate-50"
            >
              <Users className="w-4 h-4 text-[#C69738]" />
              Speak With Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
