import React from "react";
import { Calculator } from "lucide-react";
import { query } from "@/lib/db";
import { LicPlanConfig } from "@/lib/lic-calculator";
import { LicCalculatorClient } from "@/components/LicCalculatorClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "LIC Premium Calculator",
  description:
    "Calculate estimated LIC premiums (Yearly, Half-Yearly, Quarterly, Monthly), riders, GST, survival payouts, bonuses, and maturity benefits inside Galaxy Insurance.",
};

export default async function LicCalculatorPage() {
  let plans: LicPlanConfig[] = [];
  try {
    const res = await query<LicPlanConfig>(
      `SELECT id, plan_number, legacy_plan_number, uin, name, category, tagline, description,
              min_age, max_age, max_maturity_age, min_term, max_term, term_options, ppt_rule,
              min_sum_assured, sum_assured_step, bonus_rate_per_1000, bonus_slabs,
              fab_rate_per_1000, guaranteed_addition_per_1000, survival_benefit_rules,
              hsa_rebates, mode_rebates, gst_first_year_pct, gst_renewal_pct, gst_note,
              riders_supported, monthly_available, is_active
       FROM lic_plans
       WHERE is_active = TRUE
       ORDER BY plan_number::int ASC`
    );
    plans = res.rows.map((p) => ({
      ...p,
      bonus_rate_per_1000: Number(p.bonus_rate_per_1000),
      fab_rate_per_1000: Number(p.fab_rate_per_1000),
      guaranteed_addition_per_1000: Number(p.guaranteed_addition_per_1000),
      gst_first_year_pct: Number(p.gst_first_year_pct),
      gst_renewal_pct: Number(p.gst_renewal_pct),
    }));
  } catch (err) {
    console.error("[LicCalculatorPage] Failed to fetch LIC plans:", err);
  }

  return (
    <div className="animate-fade-up">
      <section className="no-print bg-navy-architecture text-white py-10 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            <Calculator className="w-4 h-4" />
            Integrated Estimation Engine
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold">
            LIC Premium &amp; Maturity Calculator
          </h1>
          <p className="text-sm text-slate-200 max-w-2xl">
            Calculate premiums across all payment modes, compare optional riders,
            view estimated bonuses and survival payouts, print or download a PDF
            estimate quotation, and submit an enquiry without leaving Galaxy
            Insurance.
          </p>
        </div>
      </section>

      <LicCalculatorClient plans={plans} />
    </div>
  );
}
