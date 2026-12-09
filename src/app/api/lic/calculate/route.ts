import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  calculateLicPremium,
  LicPlanConfig,
  LicRateRow,
} from "@/lib/lic-calculator";
import { licCalculateSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`lic-calc:${ip}`, 120, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Calculation limit exceeded briefly. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = licCalculateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid LIC calculator inputs" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const planRes = await query<LicPlanConfig>(
      `SELECT * FROM lic_plans WHERE plan_number = $1 AND is_active = TRUE`,
      [input.planNumber]
    );

    if (planRes.rows.length === 0) {
      return NextResponse.json(
        { error: `LIC Plan ${input.planNumber} was not found or is inactive.` },
        { status: 404 }
      );
    }

    const planRow = planRes.rows[0];
    const plan: LicPlanConfig = {
      ...planRow,
      bonus_rate_per_1000: Number(planRow.bonus_rate_per_1000),
      fab_rate_per_1000: Number(planRow.fab_rate_per_1000),
      guaranteed_addition_per_1000: Number(planRow.guaranteed_addition_per_1000),
      gst_first_year_pct: Number(planRow.gst_first_year_pct),
      gst_renewal_pct: Number(planRow.gst_renewal_pct),
    };

    const ratesRes = await query<LicRateRow>(
      `SELECT age, policy_term, ppt, rate_per_1000, source_note
       FROM lic_premium_rates
       WHERE plan_id = $1
       ORDER BY policy_term ASC, age ASC`,
      [plan.id]
    );

    const rates = ratesRes.rows.map((r) => ({
      ...r,
      rate_per_1000: Number(r.rate_per_1000),
    }));

    const result = calculateLicPremium(plan, rates, input);

    let quoteNumber: string | null = null;
    if (input.saveQuotation) {
      const session = await getSession();
      const rand = Math.floor(1000 + Math.random() * 9000);
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      quoteNumber = `GI-LIC-${plan.plan_number}-${dateStr}-${rand}`;
      await query(
        `INSERT INTO saved_quotations (user_id, plan_id, quote_number, input_payload, result_payload)
         VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)`,
        [
          session?.userId ?? null,
          plan.id,
          quoteNumber,
          JSON.stringify(input),
          JSON.stringify(result),
        ]
      );
    }

    return NextResponse.json({ result, quoteNumber });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to calculate LIC premium.";
    const status = message.includes("must be") || message.includes("Allowed") || message.includes("Minimum") || message.includes("Maximum") || message.includes("cessation") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
