import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const plansRes = await query(
      `SELECT id, plan_number, legacy_plan_number, uin, name, category, tagline, description,
              min_age, max_age, max_maturity_age, min_term, max_term, term_options, ppt_rule,
              min_sum_assured, sum_assured_step, bonus_rate_per_1000, bonus_slabs,
              fab_rate_per_1000, guaranteed_addition_per_1000, survival_benefit_rules,
              hsa_rebates, mode_rebates, gst_first_year_pct, gst_renewal_pct, gst_note,
              riders_supported, monthly_available, is_active, updated_at
       FROM lic_plans
       WHERE is_active = TRUE
       ORDER BY plan_number::int ASC`
    );

    const ratesRes = await query(
      `SELECT plan_id, age, policy_term, ppt, rate_per_1000, source_note
       FROM lic_premium_rates
       ORDER BY plan_id ASC, policy_term ASC, age ASC`
    );

    const plans = plansRes.rows.map((p) => ({
      ...p,
      bonus_rate_per_1000: Number(p.bonus_rate_per_1000),
      fab_rate_per_1000: Number(p.fab_rate_per_1000),
      guaranteed_addition_per_1000: Number(p.guaranteed_addition_per_1000),
      gst_first_year_pct: Number(p.gst_first_year_pct),
      gst_renewal_pct: Number(p.gst_renewal_pct),
      rates: ratesRes.rows
        .filter((r) => r.plan_id === p.id)
        .map((r) => ({
          ...r,
          rate_per_1000: Number(r.rate_per_1000),
        })),
    }));

    return NextResponse.json({ plans });
  } catch (err) {
    console.error("[api/lic/plans GET] Error:", err);
    return NextResponse.json(
      { error: "Unable to load LIC plans." },
      { status: 500 }
    );
  }
}
