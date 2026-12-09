import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  Sparkles,
  FileCheck2,
  Search,
} from "lucide-react";
import { query } from "@/lib/db";
import { EnquiryForm } from "@/components/EnquiryForm";
import { OFFICE_EMAIL, OFFICE_PHONE_DISPLAY, OFFICE_PHONE_HREF } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let stats = {
    hospitals: 10891,
    states: 28,
    districts: 606,
    cities: 1799,
    licPlans: 7,
  };

  try {
    const res = await query<{
      hospitals: number;
      states: number;
      districts: number;
      cities: number;
      lic_plans: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::int FROM hospitals WHERE is_active = TRUE) AS hospitals,
        (SELECT COUNT(*)::int FROM states WHERE hospital_count > 0) AS states,
        (SELECT COUNT(*)::int FROM districts WHERE hospital_count > 0) AS districts,
        (SELECT COUNT(*)::int FROM cities WHERE hospital_count > 0) AS cities,
        (SELECT COUNT(*)::int FROM lic_plans WHERE is_active = TRUE) AS lic_plans
    `);
    if (res.rows[0]) {
      stats = {
        hospitals: res.rows[0].hospitals,
        states: res.rows[0].states,
        districts: res.rows[0].districts,
        cities: res.rows[0].cities,
        licPlans: res.rows[0].lic_plans,
      };
    }
  } catch (err) {
    console.error("[HomePage] Failed to query DB stats:", err);
  }

  return (
    <div className="animate-fade-up">
      {/* HERO SECTION */}
      <section className="bg-navy-architecture text-white border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#D4AF37]/40 text-xs font-semibold tracking-wider uppercase text-[#D4AF37]">
                <Sparkles className="w-3.5 h-3.5" />
                Trusted Insurance Advisory &amp; Policyholder Support in India
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight text-white">
                Financial Protection Guided With{" "}
                <span className="text-[#D4AF37]">Clarity, Speed &amp; Integrity.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                Welcome to <strong className="text-white">GALAXY INSURANCE</strong> —
                your dedicated digital platform for <strong className="text-white">LIC</strong>{" "}
                life insurance guidance,{" "}
                <strong className="text-white">Oriental Insurance</strong>{" "}
                support, integrated LIC premium calculation, and instant{" "}
                <strong className="text-white">PAN India Network Hospital</strong> lookup.
              </p>

              {/* Prominent Required CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#C69738] hover:bg-[#b5872c] text-[#0B1B36] font-bold text-sm shadow-lg transition-all"
                >
                  Explore Insurance Services
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/lic-calculator"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-[#0B1B36] font-bold text-sm shadow-lg transition-all"
                >
                  <Calculator className="w-4 h-4 text-[#C69738]" />
                  Calculate LIC Premium
                </Link>
                <Link
                  href="/hospitals"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#13294B] hover:bg-[#1E3A5F] text-white border border-[#D4AF37]/50 font-semibold text-sm transition-all"
                >
                  <Building2 className="w-4 h-4 text-[#D4AF37]" />
                  Find Network Hospitals
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/25 font-semibold text-sm transition-all"
                >
                  <Phone className="w-4 h-4 text-[#D4AF37]" />
                  Contact Galaxy
                </Link>
              </div>
            </div>

            {/* Right Architectural Feature Panel */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-[#D4AF37] font-bold">
                      Live Database Metrics
                    </p>
                    <h2 className="text-lg font-bold text-white mt-0.5">
                      PAN India Hospital &amp; Plan Index
                    </h2>
                  </div>
                  <ShieldCheck className="w-8 h-8 text-[#D4AF37]" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#0B1B36]/80 border border-white/10 p-3.5">
                    <div className="text-2xl font-bold text-[#D4AF37]">
                      {stats.hospitals.toLocaleString("en-IN")}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Indexed Hospitals
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B1B36]/80 border border-white/10 p-3.5">
                    <div className="text-2xl font-bold text-white">
                      {stats.states} / {stats.districts}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      States &amp; Districts
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B1B36]/80 border border-white/10 p-3.5">
                    <div className="text-2xl font-bold text-white">
                      {stats.cities.toLocaleString("en-IN")}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Cities &amp; Towns Covered
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#0B1B36]/80 border border-white/10 p-3.5">
                    <div className="text-2xl font-bold text-[#D4AF37]">
                      {stats.licPlans} Plans
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Verified LIC Calculators
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <Link
                    href="/hospitals"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#D4AF37] text-[#0B1B36] font-bold text-xs uppercase tracking-wider text-center hover:bg-[#c5a02e] transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Search By State / City
                  </Link>
                  <Link
                    href="/register"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 text-white font-semibold text-xs uppercase tracking-wider text-center hover:bg-white/20 border border-white/20 transition-colors"
                  >
                    Open Customer Account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE SERVICES OVERVIEW: LIC & ORIENTAL INSURANCE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C69738]">
              Core Assistance Practice
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1B36] mt-1">
              Comprehensive Insurance Services
            </h2>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B1B36] hover:text-[#C69738] transition-colors"
          >
            View All Insurance Services &amp; Forms
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* LIC Services Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#0B1B36] text-[#D4AF37] flex items-center justify-center">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C69738]">
                  Life Insurance Assistance
                </span>
                <h3 className="text-xl font-bold text-[#0B1B36] mt-1">
                  LIC Policy &amp; Advisory Desk
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Structured plan education, verified premium estimation, new policy
                documentation support, renewal &amp; revival guidance, and maturity
                discharge checklists for LIC policyholders.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C69738] shrink-0" />
                  New Endowment, Jeevan Anand, Labh, Lakshya, Umang &amp; Bima Jyoti
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C69738] shrink-0" />
                  Renewal, grace period &amp; survival payout support
                </li>
              </ul>
            </div>
            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center gap-3">
              <Link
                href="/services#lic"
                className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold hover:bg-[#13294B]"
              >
                Explore LIC Services
              </Link>
              <Link
                href="/lic-calculator"
                className="py-2.5 px-3 rounded-xl bg-[#FDF8EC] text-[#0B1B36] border border-[#C69738]/40 text-xs font-bold hover:bg-[#f7ebc8]"
              >
                Calculator
              </Link>
            </div>
          </div>

          {/* Oriental Insurance Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#0B1B36] text-[#D4AF37] flex items-center justify-center">
                <HeartPulse className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C69738]">
                  General &amp; Health Assistance
                </span>
                <h3 className="text-xl font-bold text-[#0B1B36] mt-1">
                  Oriental Insurance Services
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated customer enquiry assistance for Oriental Insurance health
                plans, motor vehicle renewals, policy continuity documentation, and
                claim/cashless desk coordination checklists.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C69738] shrink-0" />
                  Health, Happy Family Floater, Top-Up &amp; Motor guidance
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#C69738] shrink-0" />
                  Claims checklist &amp; network hospital lookup support
                </li>
              </ul>
            </div>
            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center gap-3">
              <Link
                href="/services#oriental-insurance"
                className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold hover:bg-[#13294B]"
              >
                Explore Oriental Services
              </Link>
              <Link
                href="/hospitals"
                className="py-2.5 px-3 rounded-xl bg-[#FDF8EC] text-[#0B1B36] border border-[#C69738]/40 text-xs font-bold hover:bg-[#f7ebc8]"
              >
                Hospitals
              </Link>
            </div>
          </div>

          {/* Interactive Tools Shortcuts Card */}
          <div className="rounded-2xl bg-[#0B1B36] text-white p-6 shadow-md flex flex-col justify-between border border-[#C69738]/40">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#D4AF37] text-[#0B1B36] flex items-center justify-center">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  Self-Service Digital Tools
                </span>
                <h3 className="text-xl font-bold text-white mt-1">
                  Instant Tools For Every Policyholder
                </h3>
              </div>
              <div className="space-y-3 pt-1">
                <Link
                  href="/hospitals"
                  className="block rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition-colors"
                >
                  <div className="flex items-center justify-between font-semibold text-sm text-[#D4AF37]">
                    <span className="flex items-center gap-2">
                      <Building2 className="w-4 h-4" />
                      PAN India Hospital Finder
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    State &rarr; District &rarr; Place searchable directory across{" "}
                    {stats.hospitals.toLocaleString("en-IN")} branches.
                  </p>
                </Link>

                <Link
                  href="/lic-calculator"
                  className="block rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition-colors"
                >
                  <div className="flex items-center justify-between font-semibold text-sm text-[#D4AF37]">
                    <span className="flex items-center gap-2">
                      <Calculator className="w-4 h-4" />
                      LIC Premium &amp; Maturity Calculator
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Yearly, Half-Yearly, Quarterly, Monthly breakdown &amp; PDF export.
                  </p>
                </Link>
              </div>
            </div>
            <div className="pt-5 mt-5 border-t border-white/15">
              <Link
                href="/profile"
                className="w-full block text-center py-2.5 px-4 rounded-xl bg-white text-[#0B1B36] text-xs font-bold hover:bg-slate-100"
              >
                Customer Portal &amp; Add New Hospital
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE GALAXY */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C69738]">
              The Galaxy Standard
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1B36] mt-1">
              Why Policyholders Rely On Galaxy Insurance
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Built for real-world Indian insurance operations — transparent data,
              factual illustrations, and attentive post-enquiry support.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: "Verified LIC Rate Engine",
                desc: "Calculations use database-stored LIC tabular brochure rates, High Sum Assured rebates, modal rebates, and clear indicative bonus disclosures.",
              },
              {
                title: "Complete Hospital Directory",
                desc: "Every branch across 28 states, 606 districts, and 1,799 cities/places is searchable in milliseconds via dependent dropdowns or pincode.",
              },
              {
                title: "Community Verified Additions",
                desc: "Customers can submit local hospitals via their profile; every submission goes through Admin duplicate checks before directory publication.",
              },
              {
                title: "Zero Misleading Claims",
                desc: "We never fabricate coverage guarantees, insurer partnerships, or universal cashless promises. Accuracy and clarity always come first.",
              },
            ].map((item, idx) => (
              <div
                key={item.title}
                className="rounded-2xl bg-[#F8FAFC] border border-slate-200 p-5 space-y-2.5"
              >
                <div className="text-xs font-bold text-[#C69738] font-mono-code">
                  0{idx + 1}
                </div>
                <h3 className="font-bold text-base text-[#0B1B36]">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ENQUIRY & CONTACT SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C69738]">
              Get Assistance Today
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1B36]">
              Request Insurance Guidance From Galaxy
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Whether you need help understanding an LIC endowment illustration,
              organizing Oriental Insurance health or motor renewal paperwork, or
              verifying a hospital provider code, our team is ready to assist.
            </p>

            <div className="rounded-2xl bg-[#0B1B36] text-white p-6 space-y-4">
              <h3 className="font-bold text-base text-[#D4AF37]">
                Galaxy Assistance Desk Details
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#D4AF37] shrink-0 mt-1" />
                  <div>
                    <a href={OFFICE_PHONE_HREF} className="font-semibold hover:text-[#D4AF37] transition-colors">
                      {OFFICE_PHONE_DISPLAY}
                    </a>
                    <div className="text-xs text-slate-300">
                      Mon – Sat, 9:30 AM to 6:30 PM IST
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#D4AF37] shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold">{OFFICE_EMAIL}</div>
                    <div className="text-xs text-slate-300">
                      Policy enquiries, renewal &amp; hospital support
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-1" />
                  <div>
                    <div className="font-semibold">PAN India Support Operations</div>
                    <div className="text-xs text-slate-300">
                      Serving customers across Tamil Nadu and all Indian states
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h3 className="text-lg font-bold text-[#0B1B36] mb-1">
              Quick Customer Enquiry
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Your enquiry is stored securely in our database for representative follow-up.
            </p>
            <EnquiryForm compact />
          </div>
        </div>
      </section>
    </div>
  );
}
