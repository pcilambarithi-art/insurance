export type PaymentFrequency = "yearly" | "half_yearly" | "quarterly" | "monthly";

export interface HsaRebateSlab {
  minSa: number;
  maxSa: number | null;
  rebatePer1000: number;
}

export interface BonusSlab {
  minTerm: number;
  maxTerm: number;
  ratePer1000: number;
}

export interface RiderOption {
  code: string;
  name: string;
  description: string;
  ratePer1000Regular: number;
  ratePer1000Limited: number;
  maxSumAssured: number;
}

export interface SurvivalRule {
  type: "none" | "money_back" | "whole_life_income";
  payoutYears?: number[];
  payoutPctOfSa?: number;
  maturitySaPct?: number;
  annualIncomePctPostPpt?: number;
  note?: string;
}

export interface PptRule {
  type: "equal_to_term" | "term_minus" | "fixed" | "mapped" | "fixed_ppt_choices";
  offset?: number;
  ppt?: number;
  map?: Record<string, number>;
  pptOptions?: number[];
  termFormula?: string;
}

export interface LicPlanConfig {
  id: number;
  plan_number: string;
  legacy_plan_number: string;
  uin: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  min_age: number;
  max_age: number;
  max_maturity_age: number;
  min_term: number;
  max_term: number;
  term_options: number[];
  ppt_rule: PptRule;
  min_sum_assured: number;
  sum_assured_step: number;
  bonus_rate_per_1000: number;
  bonus_slabs: BonusSlab[];
  fab_rate_per_1000: number;
  guaranteed_addition_per_1000: number;
  survival_benefit_rules: SurvivalRule;
  hsa_rebates: HsaRebateSlab[];
  mode_rebates: Record<PaymentFrequency, number>;
  gst_first_year_pct: number;
  gst_renewal_pct: number;
  gst_note: string;
  riders_supported: RiderOption[];
  monthly_available: boolean;
  is_active: boolean;
}

export interface LicRateRow {
  age: number;
  policy_term: number;
  ppt: number;
  rate_per_1000: number;
  source_note: string;
}

export interface LicCalculationInput {
  planNumber: string;
  age: number;
  sumAssured: number;
  policyTerm: number;
  ppt?: number;
  frequency: PaymentFrequency;
  selectedRiders: string[];
  includeLegacyGstComparison?: boolean;
}

export interface LicModeBreakdown {
  mode: PaymentFrequency;
  label: string;
  installmentsPerYear: number;
  baseInstallment: number;
  riderInstallment: number;
  gstFirstYear: number;
  gstRenewal: number;
  totalFirstYearInstallment: number;
  totalRenewalInstallment: number;
  annualizedFirstYearTotal: number;
  annualizedRenewalTotal: number;
}

export interface LicCalculationResult {
  plan: {
    id: number;
    planNumber: string;
    legacyPlanNumber: string;
    uin: string;
    name: string;
    category: string;
  };
  inputs: {
    age: number;
    sumAssured: number;
    policyTerm: number;
    ppt: number;
    maturityAge: number;
    selectedFrequency: PaymentFrequency;
    selectedRiders: { code: string; name: string; annualCost: number }[];
  };
  pricing: {
    tabularRatePer1000: number;
    rateSourceNote: string;
    rateIsExactMatch: boolean;
    grossAnnualTabularPremium: number;
    hsaRebatePer1000: number;
    hsaRebateAmount: number;
    netAnnualTabularBeforeModeRebate: number;
    riderAnnualCost: number;
    gstFirstYearPct: number;
    gstRenewalPct: number;
    gstNote: string;
  };
  modes: Record<PaymentFrequency, LicModeBreakdown>;
  selectedMode: LicModeBreakdown;
  totals: {
    totalBasicPremiumPaid: number;
    totalRiderPremiumPaid: number;
    totalGstPaid: number;
    totalEstimatedOutlay: number;
  };
  benefits: {
    maturitySumAssuredPortion: number;
    bonusRatePer1000: number;
    estimatedSimpleBonusTotal: number;
    estimatedGuaranteedAdditionsTotal: number;
    estimatedFinalAdditionalBonus: number;
    survivalBenefits: { policyYear: number; ageAtPayout: number; amount: number; label: string }[];
    totalSurvivalBenefits: number;
    finalEstimatedMaturityAmount: number;
    postMaturityBenefitNote: string;
    netEstimatedGain: number;
  };
  disclaimer: string;
}

export function resolvePlanPpt(
  plan: LicPlanConfig,
  age: number,
  policyTerm: number,
  requestedPpt?: number
): { policyTerm: number; ppt: number } {
  const rule = plan.ppt_rule;
  if (rule.type === "equal_to_term") {
    return { policyTerm, ppt: policyTerm };
  }
  if (rule.type === "term_minus") {
    const offset = Number(rule.offset ?? 0);
    return { policyTerm, ppt: Math.max(1, policyTerm - offset) };
  }
  if (rule.type === "fixed") {
    return { policyTerm, ppt: Number(rule.ppt ?? policyTerm) };
  }
  if (rule.type === "mapped" && rule.map) {
    const mapped = rule.map[String(policyTerm)];
    return { policyTerm, ppt: mapped ?? policyTerm };
  }
  if (rule.type === "fixed_ppt_choices") {
    const validPpts = rule.pptOptions ?? [15, 20, 25, 30];
    const ppt =
      requestedPpt && validPpts.includes(requestedPpt) ? requestedPpt : validPpts[0];
    const computedTerm =
      rule.termFormula === "100_minus_age" ? Math.max(10, 100 - age) : policyTerm;
    return { policyTerm: computedTerm, ppt };
  }
  return { policyTerm, ppt: requestedPpt ?? policyTerm };
}

/**
 * Resolves the tabular rate per Rs 1,000 SA for a given (age, term, ppt)
 * from verified DB rate anchors using exact match first and bilinear
 * interpolation across nearest age/term anchors when intermediate points
 * are queried.
 */
export function resolveTabularRate(
  rates: LicRateRow[],
  age: number,
  policyTerm: number,
  ppt: number
): { rate: number; isExact: boolean; sourceNote: string } {
  if (!rates || rates.length === 0) {
    throw new Error("No verified tabular rates configured for this LIC plan.");
  }

  // Exact match
  const exact = rates.find(
    (r) =>
      Number(r.age) === age &&
      Number(r.policy_term) === policyTerm &&
      Number(r.ppt) === ppt
  );
  if (exact) {
    return {
      rate: Number(exact.rate_per_1000),
      isExact: true,
      sourceNote: exact.source_note || "Verified database tabular rate",
    };
  }

  // Filter by PPT if PPT varies independently (e.g., Jeevan Umang 15/20/25/30)
  const samePpt = rates.filter((r) => Number(r.ppt) === ppt);
  const candidates = samePpt.length >= 2 ? samePpt : rates;

  // Group by unique terms available in candidates
  const uniqueTerms = Array.from(
    new Set(candidates.map((r) => Number(r.policy_term)))
  ).sort((a, b) => a - b);

  const interpolateForTerm = (targetTerm: number): number => {
    const termRows = candidates
      .filter((r) => Number(r.policy_term) === targetTerm)
      .sort((a, b) => Number(a.age) - Number(b.age));

    if (termRows.length === 1) return Number(termRows[0].rate_per_1000);

    // Clamp or interpolate along age
    if (age <= Number(termRows[0].age)) {
      if (termRows.length >= 2) {
        const slope =
          (Number(termRows[1].rate_per_1000) - Number(termRows[0].rate_per_1000)) /
          Math.max(1, Number(termRows[1].age) - Number(termRows[0].age));
        return Math.max(
          1,
          Number(termRows[0].rate_per_1000) +
            Math.max(-0.5, slope) * (age - Number(termRows[0].age))
        );
      }
      return Number(termRows[0].rate_per_1000);
    }

    const last = termRows[termRows.length - 1];
    if (age >= Number(last.age)) {
      const prev = termRows[termRows.length - 2];
      const slope =
        (Number(last.rate_per_1000) - Number(prev.rate_per_1000)) /
        Math.max(1, Number(last.age) - Number(prev.age));
      return Math.max(
        1,
        Number(last.rate_per_1000) + slope * (age - Number(last.age))
      );
    }

    for (let i = 0; i < termRows.length - 1; i++) {
      const a0 = Number(termRows[i].age);
      const a1 = Number(termRows[i + 1].age);
      if (age >= a0 && age <= a1) {
        const fraction = (age - a0) / Math.max(1, a1 - a0);
        return (
          Number(termRows[i].rate_per_1000) +
          fraction *
            (Number(termRows[i + 1].rate_per_1000) -
              Number(termRows[i].rate_per_1000))
        );
      }
    }
    return Number(termRows[0].rate_per_1000);
  };

  if (uniqueTerms.includes(policyTerm)) {
    const val = interpolateForTerm(policyTerm);
    return {
      rate: Number(val.toFixed(2)),
      isExact: false,
      sourceNote:
        "Interpolated along age from verified LIC brochure anchor rates for this policy term",
    };
  }

  // Bilinear interpolation across nearest lower & upper policy terms
  let lowerTerm = uniqueTerms[0];
  let upperTerm = uniqueTerms[uniqueTerms.length - 1];
  for (let i = 0; i < uniqueTerms.length - 1; i++) {
    if (policyTerm >= uniqueTerms[i] && policyTerm <= uniqueTerms[i + 1]) {
      lowerTerm = uniqueTerms[i];
      upperTerm = uniqueTerms[i + 1];
      break;
    }
  }
  if (policyTerm < uniqueTerms[0]) {
    lowerTerm = uniqueTerms[0];
    upperTerm = uniqueTerms[Math.min(1, uniqueTerms.length - 1)];
  } else if (policyTerm > uniqueTerms[uniqueTerms.length - 1]) {
    lowerTerm = uniqueTerms[Math.max(0, uniqueTerms.length - 2)];
    upperTerm = uniqueTerms[uniqueTerms.length - 1];
  }

  const rLow = interpolateForTerm(lowerTerm);
  const rHigh = interpolateForTerm(upperTerm);
  let blended = rLow;
  if (upperTerm !== lowerTerm) {
    const tFrac = (policyTerm - lowerTerm) / (upperTerm - lowerTerm);
    blended = Math.max(5, rLow + tFrac * (rHigh - rLow));
  }

  return {
    rate: Number(blended.toFixed(2)),
    isExact: false,
    sourceNote: `Interpolated from verified LIC anchor terms (${lowerTerm}y & ${upperTerm}y) stored in admin rate table`,
  };
}

function getHsaRebatePer1000(slabs: HsaRebateSlab[], sumAssured: number): number {
  if (!slabs || slabs.length === 0) return 0;
  for (const slab of slabs) {
    const minOk = sumAssured >= slab.minSa;
    const maxOk = slab.maxSa === null || sumAssured <= slab.maxSa;
    if (minOk && maxOk) return Number(slab.rebatePer1000 || 0);
  }
  return 0;
}

function getBonusRatePer1000(plan: LicPlanConfig, policyTerm: number): number {
  if (plan.bonus_slabs && plan.bonus_slabs.length > 0) {
    for (const slab of plan.bonus_slabs) {
      if (policyTerm >= slab.minTerm && policyTerm <= slab.maxTerm) {
        return Number(slab.ratePer1000);
      }
    }
  }
  return Number(plan.bonus_rate_per_1000 || 0);
}

export function calculateLicPremium(
  plan: LicPlanConfig,
  rates: LicRateRow[],
  input: LicCalculationInput
): LicCalculationResult {
  const { age, sumAssured } = input;
  const resolved = resolvePlanPpt(plan, age, input.policyTerm, input.ppt);
  const policyTerm = resolved.policyTerm;
  const ppt = resolved.ppt;

  if (age < plan.min_age || age > plan.max_age) {
    throw new Error(
      `Entry age for ${plan.name} must be between ${plan.min_age} and ${plan.max_age} years.`
    );
  }
  if (plan.ppt_rule.type === "fixed_ppt_choices" && age + ppt > 70) {
    throw new Error(
      `For ${plan.name} with ${ppt}-year Premium Paying Term, maximum entry age is ${70 - ppt} years (premium cessation age limit: 70).`
    );
  }
  if (
    plan.term_options &&
    plan.term_options.length > 0 &&
    !plan.term_options.includes(policyTerm)
  ) {
    throw new Error(
      `Allowed policy terms for ${plan.name} are: ${plan.term_options.join(", ")} years.`
    );
  }
  if (
    plan.ppt_rule.type !== "fixed_ppt_choices" &&
    (policyTerm < plan.min_term || policyTerm > plan.max_term)
  ) {
    throw new Error(
      `Policy term for ${plan.name} must be between ${plan.min_term} and ${plan.max_term} years.`
    );
  }
  const maturityAge = age + policyTerm;
  if (maturityAge > plan.max_maturity_age) {
    throw new Error(
      `Maximum maturity age for ${plan.name} is ${plan.max_maturity_age} years (calculated maturity age: ${maturityAge}).`
    );
  }
  if (sumAssured < plan.min_sum_assured) {
    throw new Error(
      `Minimum Basic Sum Assured for ${plan.name} is ₹${plan.min_sum_assured.toLocaleString("en-IN")}.`
    );
  }

  const rateLookup = resolveTabularRate(rates, age, policyTerm, ppt);
  const unitsOf1000 = sumAssured / 1000;
  const grossAnnualTabularPremium = Math.round(rateLookup.rate * unitsOf1000);
  const hsaRebatePer1000 = getHsaRebatePer1000(plan.hsa_rebates, sumAssured);
  const hsaRebateAmount = Math.round(hsaRebatePer1000 * unitsOf1000);
  const netAnnualTabularBeforeModeRebate = Math.max(
    0,
    grossAnnualTabularPremium - hsaRebateAmount
  );

  // Selected riders calculation (AB&DB limited pay adjustment when PPT < PolicyTerm)
  const isLimitedPay = ppt < policyTerm;
  const selectedRiderItems: { code: string; name: string; annualCost: number }[] = [];
  let riderAnnualCost = 0;
  for (const code of input.selectedRiders || []) {
    const r = (plan.riders_supported || []).find((item) => item.code === code);
    if (!r) continue;
    const cappedSa = Math.min(sumAssured, r.maxSumAssured || 10000000);
    const rate = isLimitedPay ? r.ratePer1000Limited : r.ratePer1000Regular;
    const cost = Math.round((cappedSa / 1000) * rate);
    selectedRiderItems.push({ code: r.code, name: r.name, annualCost: cost });
    riderAnnualCost += cost;
  }

  // GST rule: default 0% (post Sept 22, 2025 GST exemption on individual life policies)
  // Optional legacy GST comparison toggle lets users see pre-Sept-2025 4.5% / 2.25% impact
  const gstFirstPct = input.includeLegacyGstComparison
    ? 4.5
    : Number(plan.gst_first_year_pct ?? 0);
  const gstRenewalPct = input.includeLegacyGstComparison
    ? 2.25
    : Number(plan.gst_renewal_pct ?? 0);

  const modeConfig: Record<
    PaymentFrequency,
    { label: string; divisor: number; installmentsPerYear: number }
  > = {
    yearly: { label: "Yearly (Annual)", divisor: 1, installmentsPerYear: 1 },
    half_yearly: { label: "Half-Yearly", divisor: 2, installmentsPerYear: 2 },
    quarterly: { label: "Quarterly", divisor: 4, installmentsPerYear: 4 },
    monthly: { label: "Monthly (NACH)", divisor: 12, installmentsPerYear: 12 },
  };

  const modes = {} as Record<PaymentFrequency, LicModeBreakdown>;
  (["yearly", "half_yearly", "quarterly", "monthly"] as PaymentFrequency[]).forEach(
    (modeKey) => {
      const cfg = modeConfig[modeKey];
      const modeRebatePct = Number(plan.mode_rebates?.[modeKey] ?? 0);
      const modeRebateAmount = Math.round(grossAnnualTabularPremium * modeRebatePct);
      const netAnnualBasicForMode = Math.max(
        0,
        netAnnualTabularBeforeModeRebate - modeRebateAmount
      );

      const baseInstallment = Math.round(netAnnualBasicForMode / cfg.divisor);
      const riderInstallment = Math.round(riderAnnualCost / cfg.divisor);
      const subtotalInstallment = baseInstallment + riderInstallment;
      const gstFirstYear = Math.round((subtotalInstallment * gstFirstPct) / 100);
      const gstRenewal = Math.round((subtotalInstallment * gstRenewalPct) / 100);
      const totalFirstYearInstallment = subtotalInstallment + gstFirstYear;
      const totalRenewalInstallment = subtotalInstallment + gstRenewal;

      modes[modeKey] = {
        mode: modeKey,
        label: cfg.label,
        installmentsPerYear: cfg.installmentsPerYear,
        baseInstallment,
        riderInstallment,
        gstFirstYear,
        gstRenewal,
        totalFirstYearInstallment,
        totalRenewalInstallment,
        annualizedFirstYearTotal: totalFirstYearInstallment * cfg.installmentsPerYear,
        annualizedRenewalTotal: totalRenewalInstallment * cfg.installmentsPerYear,
      };
    }
  );

  const selectedFrequency: PaymentFrequency =
    !plan.monthly_available && input.frequency === "monthly"
      ? "quarterly"
      : input.frequency;
  const selectedMode = modes[selectedFrequency];

  const totalBasicPremiumPaid =
    selectedMode.baseInstallment * selectedMode.installmentsPerYear * ppt;
  const totalRiderPremiumPaid =
    selectedMode.riderInstallment * selectedMode.installmentsPerYear * ppt;
  const totalGstPaid =
    (selectedMode.gstFirstYear +
      selectedMode.gstRenewal * Math.max(0, ppt - 1)) *
    selectedMode.installmentsPerYear;
  const totalEstimatedOutlay =
    totalBasicPremiumPaid + totalRiderPremiumPaid + totalGstPaid;

  // Survival Benefits & Maturity Benefits
  const survivalRules = plan.survival_benefit_rules || { type: "none" };
  const survivalBenefits: {
    policyYear: number;
    ageAtPayout: number;
    amount: number;
    label: string;
  }[] = [];

  if (
    survivalRules.type === "money_back" &&
    Array.isArray(survivalRules.payoutYears) &&
    survivalRules.payoutPctOfSa
  ) {
    for (const yr of survivalRules.payoutYears) {
      const amt = Math.round((sumAssured * survivalRules.payoutPctOfSa) / 100);
      survivalBenefits.push({
        policyYear: yr,
        ageAtPayout: age + yr,
        amount: amt,
        label: `${survivalRules.payoutPctOfSa}% Survival Benefit (End of Year ${yr})`,
      });
    }
  } else if (
    survivalRules.type === "whole_life_income" &&
    survivalRules.annualIncomePctPostPpt
  ) {
    const annualAmt = Math.round(
      (sumAssured * survivalRules.annualIncomePctPostPpt) / 100
    );
    const startYear = ppt;
    const endYear = 99 - age;
    for (let yr = startYear; yr <= endYear; yr++) {
      survivalBenefits.push({
        policyYear: yr,
        ageAtPayout: age + yr,
        amount: annualAmt,
        label: `8% Annual Survival Income (Age ${age + yr})`,
      });
    }
  }

  const totalSurvivalBenefits = survivalBenefits.reduce((acc, s) => acc + s.amount, 0);

  const maturityPct =
    survivalRules.type === "money_back"
      ? Number(survivalRules.maturitySaPct ?? 40)
      : 100;
  const maturitySumAssuredPortion = Math.round((sumAssured * maturityPct) / 100);

  const bonusRatePer1000 = getBonusRatePer1000(plan, policyTerm);
  const estimatedSimpleBonusTotal = Math.round(
    bonusRatePer1000 * unitsOf1000 * policyTerm
  );
  const estimatedGuaranteedAdditionsTotal = Math.round(
    Number(plan.guaranteed_addition_per_1000 || 0) * unitsOf1000 * policyTerm
  );
  // FAB typically applies on participating plans with term >= 15 yrs
  const estimatedFinalAdditionalBonus =
    Number(plan.fab_rate_per_1000 || 0) > 0 && policyTerm >= 15
      ? Math.round(Number(plan.fab_rate_per_1000) * unitsOf1000)
      : 0;

  const finalEstimatedMaturityAmount =
    maturitySumAssuredPortion +
    estimatedSimpleBonusTotal +
    estimatedGuaranteedAdditionsTotal +
    estimatedFinalAdditionalBonus;

  const postMaturityBenefitNote =
    survivalRules.note ||
    (plan.plan_number === "715" || plan.legacy_plan_number === "915"
      ? `After receiving ₹${finalEstimatedMaturityAmount.toLocaleString("en-IN")} at maturity, extended life risk cover of ₹${sumAssured.toLocaleString("en-IN")} continues for whole life.`
      : "");

  const netEstimatedGain =
    finalEstimatedMaturityAmount + totalSurvivalBenefits - totalEstimatedOutlay;

  return {
    plan: {
      id: plan.id,
      planNumber: plan.plan_number,
      legacyPlanNumber: plan.legacy_plan_number,
      uin: plan.uin,
      name: plan.name,
      category: plan.category,
    },
    inputs: {
      age,
      sumAssured,
      policyTerm,
      ppt,
      maturityAge,
      selectedFrequency,
      selectedRiders: selectedRiderItems,
    },
    pricing: {
      tabularRatePer1000: rateLookup.rate,
      rateSourceNote: rateLookup.sourceNote,
      rateIsExactMatch: rateLookup.isExact,
      grossAnnualTabularPremium,
      hsaRebatePer1000,
      hsaRebateAmount,
      netAnnualTabularBeforeModeRebate,
      riderAnnualCost,
      gstFirstYearPct: gstFirstPct,
      gstRenewalPct: gstRenewalPct,
      gstNote: input.includeLegacyGstComparison
        ? "Illustrative pre-Sept 2025 GST comparison (4.5% Year 1 / 2.25% Renewal). Current individual life insurance GST is 0% (effective 22 Sept 2025)."
        : plan.gst_note ||
          "Individual life insurance policies are exempt from GST (0%) effective 22 Sept 2025.",
    },
    modes,
    selectedMode,
    totals: {
      totalBasicPremiumPaid,
      totalRiderPremiumPaid,
      totalGstPaid,
      totalEstimatedOutlay,
    },
    benefits: {
      maturitySumAssuredPortion,
      bonusRatePer1000,
      estimatedSimpleBonusTotal,
      estimatedGuaranteedAdditionsTotal,
      estimatedFinalAdditionalBonus,
      survivalBenefits,
      totalSurvivalBenefits,
      finalEstimatedMaturityAmount,
      postMaturityBenefitNote,
      netEstimatedGain,
    },
    disclaimer:
      "IMPORTANT ESTIMATE NOTICE: This illustration is an indicative calculation generated by Galaxy Insurance based on verified LIC tabular brochure rates and assumed bonus rates stored in our database. Bonus rates and Final Additional Bonus (FAB) depend on future experience and LIC declarations; Guaranteed Additions (where stated) are policy-specific. This is NOT an official LIC quotation or policy contract.",
  };
}
