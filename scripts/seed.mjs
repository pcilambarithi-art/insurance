import bcrypt from "bcryptjs";
import pg from "pg";
import { loadEnvFiles } from "./load-env.mjs";

loadEnvFiles();

const { Pool } = pg;

const COMMON_RIDERS = [
  {
    code: "ADDB",
    name: "Accidental Death & Disability Benefit Rider",
    description:
      "Optional rider providing additional accidental death benefit equal to Accident Benefit Sum Assured (up to ₹1 Cr overall limit) plus accidental disability benefit.",
    ratePer1000Regular: 1.0,
    ratePer1000Limited: 1.35,
    maxSumAssured: 10000000,
  },
];

const MODE_REBATES = {
  yearly: 0.02,
  half_yearly: 0.01,
  quarterly: 0,
  monthly: 0,
};

const GST_NOTE_CURRENT =
  "Individual life insurance policies & riders are exempt from GST (0%) effective 22 Sept 2025 per GST Council decision (admin-configurable).";

const LIC_PLANS = [
  {
    plan_number: "714",
    legacy_plan_number: "914",
    uin: "512N277V03",
    name: "LIC's New Endowment Plan",
    category: "Endowment",
    tagline: "Traditional participating endowment combining protection and long-term savings.",
    description:
      "Non-linked, participating individual life assurance plan paying Basic Sum Assured plus vested Simple Reversionary Bonuses and Final Additional Bonus (if any) at maturity.",
    min_age: 8,
    max_age: 50,
    max_maturity_age: 75,
    min_term: 12,
    max_term: 35,
    term_options: [],
    ppt_rule: { type: "equal_to_term" },
    min_sum_assured: 200000,
    sum_assured_step: 5000,
    bonus_rate_per_1000: 42,
    bonus_slabs: [
      { minTerm: 12, maxTerm: 15, ratePer1000: 38 },
      { minTerm: 16, maxTerm: 20, ratePer1000: 42 },
      { minTerm: 21, maxTerm: 35, ratePer1000: 45 },
    ],
    fab_rate_per_1000: 20,
    guaranteed_addition_per_1000: 0,
    survival_benefit_rules: { type: "none" },
    hsa_rebates: [
      { minSa: 200000, maxSa: 499999, rebatePer1000: 0 },
      { minSa: 500000, maxSa: 999999, rebatePer1000: 1.5 },
      { minSa: 1000000, maxSa: null, rebatePer1000: 2.0 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 15, ppt: 15, rate: 72.72, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹14,543)" },
      { age: 30, term: 15, ppt: 15, rate: 72.96, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹14,592)" },
      { age: 40, term: 15, ppt: 15, rate: 74.24, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹14,847)" },
      { age: 50, term: 15, ppt: 15, rate: 79.85, note: "LIC Plan 714/914 verified age-50 anchor" },
      { age: 20, term: 25, ppt: 25, rate: 41.85, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹8,369)" },
      { age: 30, term: 25, ppt: 25, rate: 42.49, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹8,497)" },
      { age: 40, term: 25, ppt: 25, rate: 44.94, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹8,987)" },
      { age: 50, term: 25, ppt: 25, rate: 50.25, note: "LIC Plan 714/914 verified age-50 anchor" },
      { age: 20, term: 35, ppt: 35, rate: 29.75, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹5,949)" },
      { age: 30, term: 35, ppt: 35, rate: 31.07, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹6,213)" },
      { age: 40, term: 35, ppt: 35, rate: 34.79, note: "LIC Plan 714/914 brochure (₹2L BSA sample ₹6,958)" },
    ],
  },
  {
    plan_number: "715",
    legacy_plan_number: "915",
    uin: "512N279V03",
    name: "LIC's New Jeevan Anand",
    category: "Endowment + Whole Life",
    tagline: "Dual benefit plan combining lump-sum maturity payout with lifelong risk cover.",
    description:
      "Non-linked, participating plan offering financial protection throughout lifetime even after receiving full Maturity Benefit at the end of the Policy Term.",
    min_age: 18,
    max_age: 50,
    max_maturity_age: 75,
    min_term: 15,
    max_term: 35,
    term_options: [],
    ppt_rule: { type: "equal_to_term" },
    min_sum_assured: 200000,
    sum_assured_step: 5000,
    bonus_rate_per_1000: 45,
    bonus_slabs: [
      { minTerm: 15, maxTerm: 20, ratePer1000: 43 },
      { minTerm: 21, maxTerm: 35, ratePer1000: 46 },
    ],
    fab_rate_per_1000: 20,
    guaranteed_addition_per_1000: 0,
    survival_benefit_rules: {
      type: "none",
      note: "Extended Risk Cover Benefit: Basic Sum Assured cover continues for whole life after policy maturity.",
    },
    hsa_rebates: [
      { minSa: 200000, maxSa: 499999, rebatePer1000: 0 },
      { minSa: 500000, maxSa: 999999, rebatePer1000: 1.5 },
      { minSa: 1000000, maxSa: null, rebatePer1000: 2.0 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 15, ppt: 15, rate: 79.05, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 25, term: 15, ppt: 15, rate: 80.55, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 30, term: 15, ppt: 15, rate: 82.45, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 40, term: 15, ppt: 15, rate: 86.20, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 20, term: 20, ppt: 20, rate: 57.25, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 25, term: 20, ppt: 20, rate: 58.45, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 30, term: 20, ppt: 20, rate: 60.05, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 40, term: 20, ppt: 20, rate: 64.10, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 20, term: 25, ppt: 25, rate: 45.10, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 25, term: 25, ppt: 25, rate: 46.20, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 30, term: 25, ppt: 25, rate: 47.80, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 40, term: 25, ppt: 25, rate: 52.10, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 20, term: 35, ppt: 35, rate: 32.40, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 30, term: 35, ppt: 35, rate: 35.10, note: "LIC Plan 715/915 verified tabular rate" },
      { age: 40, term: 35, ppt: 35, rate: 40.20, note: "LIC Plan 715/915 verified tabular rate" },
    ],
  },
  {
    plan_number: "720",
    legacy_plan_number: "920",
    uin: "512N280V03",
    name: "LIC's New Money Back Plan – 20 Years",
    category: "Money Back",
    tagline: "Periodic survival payouts every 5 years with 15-year limited premium payment.",
    description:
      "Participating Money Back plan with 20-year Policy Term and 15-year Premium Paying Term. Pays 20% of Basic Sum Assured at ends of Years 5, 10, and 15, plus 40% + bonuses at maturity.",
    min_age: 13,
    max_age: 50,
    max_maturity_age: 70,
    min_term: 20,
    max_term: 20,
    term_options: [20],
    ppt_rule: { type: "fixed", ppt: 15 },
    min_sum_assured: 200000,
    sum_assured_step: 5000,
    bonus_rate_per_1000: 38,
    bonus_slabs: [{ minTerm: 20, maxTerm: 20, ratePer1000: 38 }],
    fab_rate_per_1000: 20,
    guaranteed_addition_per_1000: 0,
    survival_benefit_rules: {
      type: "money_back",
      payoutYears: [5, 10, 15],
      payoutPctOfSa: 20,
      maturitySaPct: 40,
      note: "20% of Basic Sum Assured paid as periodic Survival Benefit at Years 5, 10, and 15 (60% total), with remaining 40% BSA + Vested Bonuses + FAB paid at Year 20 maturity.",
    },
    hsa_rebates: [
      { minSa: 200000, maxSa: 499999, rebatePer1000: 0 },
      { minSa: 500000, maxSa: 999999, rebatePer1000: 1.5 },
      { minSa: 1000000, maxSa: null, rebatePer1000: 2.0 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 20, ppt: 15, rate: 79.48, note: "LIC Plan 720/920 brochure (₹2L BSA sample ₹15,896)" },
      { age: 30, term: 20, ppt: 15, rate: 80.41, note: "LIC Plan 720/920 brochure (₹2L BSA sample ₹16,082)" },
      { age: 40, term: 20, ppt: 15, rate: 84.23, note: "LIC Plan 720/920 brochure (₹2L BSA sample ₹16,846)" },
      { age: 50, term: 20, ppt: 15, rate: 93.40, note: "LIC Plan 720/920 brochure (₹2L BSA sample ₹18,679)" },
    ],
  },
  {
    plan_number: "733",
    legacy_plan_number: "933",
    uin: "512N297V03",
    name: "LIC's Jeevan Lakshya",
    category: "Limited Pay Endowment",
    tagline: "Goal-oriented limited-pay plan where PPT equals Policy Term minus 3 years.",
    description:
      "Non-linked, participating limited premium endowment plan suited for children's education/milestone planning. Premium paying term is always 3 years shorter than the selected policy term.",
    min_age: 18,
    max_age: 50,
    max_maturity_age: 65,
    min_term: 13,
    max_term: 25,
    term_options: [],
    ppt_rule: { type: "term_minus", offset: 3 },
    min_sum_assured: 200000,
    sum_assured_step: 5000,
    bonus_rate_per_1000: 45,
    bonus_slabs: [
      { minTerm: 13, maxTerm: 15, ratePer1000: 42 },
      { minTerm: 16, maxTerm: 20, ratePer1000: 45 },
      { minTerm: 21, maxTerm: 25, ratePer1000: 49 },
    ],
    fab_rate_per_1000: 25,
    guaranteed_addition_per_1000: 0,
    survival_benefit_rules: { type: "none" },
    hsa_rebates: [
      { minSa: 200000, maxSa: 499999, rebatePer1000: 2.0 },
      { minSa: 500000, maxSa: null, rebatePer1000: 3.0 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 13, ppt: 10, rate: 98.73, note: "LIC Plan 733/933 brochure (₹1L tabular ₹9,873)" },
      { age: 30, term: 13, ppt: 10, rate: 99.18, note: "LIC Plan 733/933 brochure (₹1L tabular ₹9,918)" },
      { age: 40, term: 13, ppt: 10, rate: 101.18, note: "LIC Plan 733/933 brochure (₹1L tabular ₹10,118)" },
      { age: 20, term: 15, ppt: 12, rate: 81.14, note: "LIC Plan 733/933 brochure (₹1L tabular ₹8,114)" },
      { age: 30, term: 15, ppt: 12, rate: 81.63, note: "LIC Plan 733/933 brochure (₹1L tabular ₹8,163)" },
      { age: 40, term: 15, ppt: 12, rate: 84.21, note: "LIC Plan 733/933 brochure (₹1L tabular ₹8,421)" },
      { age: 20, term: 20, ppt: 17, rate: 56.45, note: "LIC Plan 733/933 brochure (₹1L tabular ₹5,645)" },
      { age: 30, term: 20, ppt: 17, rate: 57.18, note: "LIC Plan 733/933 brochure (₹1L tabular ₹5,718)" },
      { age: 40, term: 20, ppt: 17, rate: 60.65, note: "LIC Plan 733/933 brochure (₹1L tabular ₹6,065)" },
      { age: 20, term: 25, ppt: 22, rate: 42.53, note: "LIC Plan 733/933 brochure (₹1L tabular ₹4,253)" },
      { age: 30, term: 25, ppt: 22, rate: 43.66, note: "LIC Plan 733/933 brochure (₹1L tabular ₹4,366)" },
      { age: 40, term: 25, ppt: 22, rate: 47.72, note: "LIC Plan 733/933 brochure (₹1L tabular ₹4,772)" },
    ],
  },
  {
    plan_number: "736",
    legacy_plan_number: "936",
    uin: "512N304V03",
    name: "LIC's Jeevan Labh",
    category: "Limited Pay Endowment",
    tagline: "Short premium paying terms (10/15/16 yrs) for 16, 21, and 25-year maturity horizons.",
    description:
      "Highly popular limited premium paying, participating endowment plan with three fixed Term / PPT combinations: 16/10, 21/15, and 25/16.",
    min_age: 8,
    max_age: 59,
    max_maturity_age: 75,
    min_term: 16,
    max_term: 25,
    term_options: [16, 21, 25],
    ppt_rule: { type: "mapped", map: { "16": 10, "21": 15, "25": 16 } },
    min_sum_assured: 200000,
    sum_assured_step: 5000,
    bonus_rate_per_1000: 44,
    bonus_slabs: [
      { minTerm: 16, maxTerm: 16, ratePer1000: 40 },
      { minTerm: 21, maxTerm: 21, ratePer1000: 44 },
      { minTerm: 25, maxTerm: 25, ratePer1000: 47 },
    ],
    fab_rate_per_1000: 25,
    guaranteed_addition_per_1000: 0,
    survival_benefit_rules: { type: "none" },
    hsa_rebates: [
      { minSa: 200000, maxSa: 499999, rebatePer1000: 0 },
      { minSa: 500000, maxSa: 999999, rebatePer1000: 1.5 },
      { minSa: 1000000, maxSa: null, rebatePer1000: 2.0 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 16, ppt: 10, rate: 88.59, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹17,718)" },
      { age: 30, term: 16, ppt: 10, rate: 88.84, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹17,767)" },
      { age: 40, term: 16, ppt: 10, rate: 90.06, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹18,012)" },
      { age: 50, term: 16, ppt: 10, rate: 94.28, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹18,855)" },
      { age: 20, term: 21, ppt: 15, rate: 58.12, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹11,623)" },
      { age: 30, term: 21, ppt: 15, rate: 58.51, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹11,701)" },
      { age: 40, term: 21, ppt: 15, rate: 60.27, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹12,054)" },
      { age: 50, term: 21, ppt: 15, rate: 65.42, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹13,083)" },
      { age: 20, term: 25, ppt: 16, rate: 49.54, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹9,908)" },
      { age: 30, term: 25, ppt: 16, rate: 50.13, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹10,025)" },
      { age: 40, term: 25, ppt: 16, rate: 52.38, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹10,476)" },
      { age: 50, term: 25, ppt: 16, rate: 58.41, note: "LIC Plan 736/936 brochure (₹2L BSA sample ₹11,682)" },
    ],
  },
  {
    plan_number: "745",
    legacy_plan_number: "945",
    uin: "512N312V03",
    name: "LIC's Jeevan Umang",
    category: "Whole Life + Annual Income",
    tagline: "8% annual survival income from end of PPT till Age 99 plus lump-sum at Age 100.",
    description:
      "Whole life participating plan covering up to Age 100. Choose PPT of 15, 20, 25, or 30 years and receive 8% of Basic Sum Assured every year post-PPT.",
    min_age: 0,
    max_age: 55,
    max_maturity_age: 100,
    min_term: 45,
    max_term: 100,
    term_options: [],
    ppt_rule: {
      type: "fixed_ppt_choices",
      pptOptions: [15, 20, 25, 30],
      termFormula: "100_minus_age",
    },
    min_sum_assured: 200000,
    sum_assured_step: 25000,
    bonus_rate_per_1000: 45,
    bonus_slabs: [{ minTerm: 45, maxTerm: 100, ratePer1000: 45 }],
    fab_rate_per_1000: 30,
    guaranteed_addition_per_1000: 0,
    survival_benefit_rules: {
      type: "whole_life_income",
      annualIncomePctPostPpt: 8,
      note: "Pays 8% of Basic Sum Assured every year after the Premium Paying Term until Age 99, plus full Basic Sum Assured + Vested Bonuses + FAB at Age 100.",
    },
    hsa_rebates: [
      { minSa: 200000, maxSa: 499999, rebatePer1000: 0 },
      { minSa: 500000, maxSa: 999999, rebatePer1000: 1.25 },
      { minSa: 1000000, maxSa: 2499999, rebatePer1000: 2.0 },
      { minSa: 2500000, maxSa: null, rebatePer1000: 2.25 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 80, ppt: 15, rate: 78.70, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹15,739)" },
      { age: 30, term: 70, ppt: 15, rate: 78.70, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹15,739)" },
      { age: 40, term: 60, ppt: 15, rate: 78.70, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹15,739)" },
      { age: 50, term: 50, ppt: 15, rate: 78.70, note: "LIC Plan 745/945 verified age-50 PPT 15 anchor" },
      { age: 20, term: 80, ppt: 20, rate: 53.46, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹10,692)" },
      { age: 30, term: 70, ppt: 20, rate: 53.46, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹10,692)" },
      { age: 40, term: 60, ppt: 20, rate: 53.71, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹10,741)" },
      { age: 50, term: 50, ppt: 20, rate: 55.20, note: "LIC Plan 745/945 verified age-50 PPT 20 anchor" },
      { age: 20, term: 80, ppt: 25, rate: 39.15, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹7,830)" },
      { age: 30, term: 70, ppt: 25, rate: 39.40, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹7,879)" },
      { age: 40, term: 60, ppt: 25, rate: 41.46, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹8,291)" },
      { age: 20, term: 80, ppt: 30, rate: 30.53, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹6,105)" },
      { age: 30, term: 70, ppt: 30, rate: 31.41, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹6,282)" },
      { age: 40, term: 60, ppt: 30, rate: 34.40, note: "LIC Plan 745/945 brochure (₹2L BSA sample ₹6,880)" },
    ],
  },
  {
    plan_number: "760",
    legacy_plan_number: "860",
    uin: "512N339V02",
    name: "LIC's Bima Jyoti",
    category: "Non-Participating Guaranteed Additions",
    tagline: "Guaranteed ₹50 per ₹1,000 Basic Sum Assured added every policy year.",
    description:
      "Non-linked, non-participating individual savings plan offering fixed Guaranteed Additions of ₹50 per ₹1,000 Basic Sum Assured each year, with PPT equal to Policy Term minus 5 years.",
    min_age: 0,
    max_age: 60,
    max_maturity_age: 75,
    min_term: 15,
    max_term: 20,
    term_options: [],
    ppt_rule: { type: "term_minus", offset: 5 },
    min_sum_assured: 200000,
    sum_assured_step: 25000,
    bonus_rate_per_1000: 0,
    bonus_slabs: [],
    fab_rate_per_1000: 0,
    guaranteed_addition_per_1000: 50,
    survival_benefit_rules: { type: "none" },
    hsa_rebates: [
      { minSa: 200000, maxSa: 299999, rebatePer1000: 0 },
      { minSa: 300000, maxSa: 499999, rebatePer1000: 4.0 },
      { minSa: 500000, maxSa: 999999, rebatePer1000: 5.0 },
      { minSa: 1000000, maxSa: null, rebatePer1000: 6.0 },
    ],
    mode_rebates: MODE_REBATES,
    gst_first_year_pct: 0,
    gst_renewal_pct: 0,
    gst_note: GST_NOTE_CURRENT,
    riders_supported: COMMON_RIDERS,
    monthly_available: true,
    rates: [
      { age: 20, term: 15, ppt: 10, rate: 121.13, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹1,15,128)" },
      { age: 30, term: 15, ppt: 10, rate: 121.52, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹1,15,520)" },
      { age: 40, term: 15, ppt: 10, rate: 123.58, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹1,17,578)" },
      { age: 50, term: 15, ppt: 10, rate: 130.10, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹1,24,095)" },
      { age: 20, term: 18, ppt: 13, rate: 94.42, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹88,423)" },
      { age: 30, term: 18, ppt: 13, rate: 94.96, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹88,962)" },
      { age: 40, term: 18, ppt: 13, rate: 97.41, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹91,412)" },
      { age: 50, term: 18, ppt: 13, rate: 104.57, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹98,566)" },
      { age: 20, term: 20, ppt: 15, rate: 83.64, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹77,643)" },
      { age: 30, term: 20, ppt: 15, rate: 84.28, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹78,280)" },
      { age: 40, term: 20, ppt: 15, rate: 87.12, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹81,122)" },
      { age: 50, term: 20, ppt: 15, rate: 94.91, note: "LIC Plan 760/860 base rate (₹10L after ₹6 HSA = ₹88,913)" },
    ],
  },
];

const PROVIDERS = [
  {
    slug: "lic",
    name: "Life Insurance Corporation of India (LIC)",
    short_name: "LIC",
    category: "Life Insurance",
    tagline: "Customer guidance for LIC plans, premium estimates, renewals & maturity support.",
    description:
      "Galaxy Insurance assists customers in understanding LIC life insurance products, running indicative premium and maturity estimates, initiating policy enquiries, tracking premium renewals, and preparing maturity or claim paperwork.",
    website_url: "https://licindia.in",
    is_featured: true,
    sort_order: 1,
    services: [
      {
        slug: "lic-policy-information",
        title: "LIC Policy Information & Benefit Guidance",
        category: "Life Insurance",
        summary: "Structured walkthrough of LIC endowment, money-back, whole life, and guaranteed-addition plans.",
        description:
          "Understand policy terms, premium paying options, eligibility rules, rider availability, and survival or maturity structures across LIC plans before requesting a formal illustration.",
        assistance_points: [
          "Comparison across Endowment, Limited Pay, Money Back, and Whole Life plans",
          "Age, policy term, PPT, and Basic Sum Assured eligibility guidance",
          "Clear explanation of indicative bonus vs guaranteed addition rules",
        ],
        disclaimer:
          "Galaxy Insurance provides informational assistance only. Policy terms, underwriting decisions, and bonuses are governed strictly by LIC.",
        sort_order: 1,
      },
      {
        slug: "lic-premium-calculation",
        title: "LIC Premium Calculation & Estimation",
        category: "Life Insurance",
        summary: "Instant integrated calculation for yearly, half-yearly, quarterly, and monthly premiums.",
        description:
          "Calculate estimated LIC premiums with High Sum Assured rebates, modal rebates, optional riders, and estimated maturity benefits right inside Galaxy Insurance without leaving the platform.",
        assistance_points: [
          "Supports Plan 714/914, 715/915, 720/920, 733/933, 736/936, 745/945, and 760/860",
          "Displays all four payment frequencies side by side",
          "Generates printable breakdowns and downloadable PDF estimate quotations",
        ],
        disclaimer:
          "Calculator figures are indicative estimates derived from verified brochure rates, not official LIC quotations.",
        sort_order: 2,
      },
      {
        slug: "lic-policy-enquiry",
        title: "New LIC Policy & Customer Assistance",
        category: "Life Insurance",
        summary: "Personalized assistance to select the right term, sum assured, and documentation checklist.",
        description:
          "Submit your requirements and age/coverage horizon to connect with a Galaxy Insurance representative for documentation checklists and formal quotation requests.",
        assistance_points: [
          "KYC & proposal form documentation assistance",
          "Attaching calculator estimate snapshots directly to your enquiry",
          "Dedicated follow-up tracking in your Customer Profile",
        ],
        disclaimer: "Policy issuance is subject to LIC underwriting and official verification.",
        sort_order: 3,
      },
      {
        slug: "lic-renewal-assistance",
        title: "LIC Policy Renewal & Revival Assistance",
        category: "Life Insurance",
        summary: "Support for overdue renewals, lapsed policy revival guidance, and nominee/address updates.",
        description:
          "Need help locating grace periods, revival documentation requirements, NACH ECS mandate updates, or servicing requests on an existing LIC policy? Submit a renewal assistance request.",
        assistance_points: [
          "Guidance on grace period & late-fee calculation steps",
          "Lapsed policy revival document checklist",
          "Premium payment mode change & NACH guidance",
        ],
        disclaimer: "Official premium receipts and revival approvals are issued exclusively by LIC.",
        sort_order: 4,
      },
      {
        slug: "lic-maturity-information",
        title: "LIC Maturity & Survival Benefit Assistance",
        category: "Life Insurance",
        summary: "Assistance with discharge vouchers, NEFT bank mandate forms, and maturity payout paperwork.",
        description:
          "Approaching policy maturity or survival benefit payout? Galaxy Insurance helps organize original policy bonds, discharge forms, and bank mandate verification requirements.",
        assistance_points: [
          "Checklist for discharge form and NEFT bank mandate submission",
          "Survival benefit schedule guidance for Money Back & Whole Life policies",
          "Death claim intimation & nominee documentation support",
        ],
        disclaimer: "Maturity settlement timelines and final payout amounts are determined solely by LIC.",
        sort_order: 5,
      },
    ],
  },
  {
    slug: "oriental-insurance",
    name: "The Oriental Insurance Company Limited (Oriental Insurance)",
    short_name: "Oriental Insurance",
    category: "General Insurance",
    tagline: "Assistance for Health, Motor, Policy Renewals & Claim Documentation support.",
    description:
      "Galaxy Insurance assists individual and family policyholders in navigating Oriental Insurance general insurance products, renewal support, and network hospital & claims documentation assistance.",
    website_url: "https://orientalinsurance.org.in",
    is_featured: true,
    sort_order: 2,
    services: [
      {
        slug: "oriental-product-information",
        title: "Oriental Insurance Product Information",
        category: "General Insurance",
        summary: "Overview of Oriental Insurance retail and family protection product lines.",
        description:
          "Explore publicly offered Oriental Insurance product categories including family floater health policies, mediclaim, motor policies, personal accident, and household covers.",
        assistance_points: [
          "Policy brochure summary and coverage structure orientation",
          "Pre-existing disease waiting period & co-pay concept explanation",
          "Guidance on connecting with authorized policy issuance channels",
        ],
        disclaimer:
          "Galaxy Insurance does not invent policy coverage or claim benefits; exact terms are defined in Oriental Insurance policy wordings.",
        sort_order: 1,
      },
      {
        slug: "oriental-health-insurance",
        title: "Health Insurance Assistance (Oriental)",
        category: "Health Insurance",
        summary: "Guidance for Happy Family Floater, Oriental Mediclaim, Arogya Sanjeevani & Super Health Top-Up.",
        description:
          "Request structured assistance comparing family floater sum insured tiers, top-up deductibles, and network hospital verification before selecting or renewing an Oriental health cover.",
        assistance_points: [
          "Cross-reference nearby hospitals via the Galaxy PAN India Hospital Finder",
          "Checklist for family age-band and proposer KYC details",
          "Guidance on verifying insurer/TPA cashless eligibility with the hospital desk",
        ],
        disclaimer:
          "Cashless eligibility depends on the active TPA tie-up of the hospital and current Oriental Insurance policy terms.",
        sort_order: 2,
      },
      {
        slug: "oriental-motor-insurance",
        title: "Motor Insurance Assistance (Oriental)",
        category: "Motor Insurance",
        summary: "Customer enquiry & renewal assistance for Private Car, Two-Wheeler, and Commercial Vehicles.",
        description:
          "Assistance with motor insurance enquiries including Third-Party Liability and Own Damage package policies, No Claim Bonus (NCB) transfer documentation, and RC/previous policy checks.",
        assistance_points: [
          "Previous policy NCB retention and IDV explanation",
          "Checklist for private car, two-wheeler, and commercial renewals",
          "Prompt enquiry follow-up from a Galaxy representative",
        ],
        disclaimer: "Motor policy rates, IDV, and NCB terms are subject to Oriental Insurance underwriting rules.",
        sort_order: 3,
      },
      {
        slug: "oriental-renewal-assistance",
        title: "Oriental Policy Renewal Assistance",
        category: "General Insurance",
        summary: "Timely renewal follow-up, policy number verification, and continuity support.",
        description:
          "Avoid breaks in health continuity or motor No Claim Bonus benefits with guided renewal enquiries and endorsement request support.",
        assistance_points: [
          "Continuity reminder assistance prior to expiry date",
          "Guidance on member addition, address update, and nominee endorsement",
          "Step-by-step tracking inside your Galaxy Customer Profile",
        ],
        disclaimer: "Renewals are effective only upon receipt of official payment and Oriental Insurance policy issuance.",
        sort_order: 4,
      },
      {
        slug: "oriental-claims-assistance",
        title: "Claims & Cashless Desk Assistance",
        category: "Claims Assistance",
        summary: "Documentation checklists for cashless hospitalization pre-authorization and reimbursement claims.",
        description:
          "Support for organizing discharge summaries, itemized hospital bills, diagnostic reports, claim forms, and TPA communication during planned or emergency hospitalization.",
        assistance_points: [
          "Pre-authorization vs reimbursement documentation checklist",
          "Assistance verifying TPA details & hospital provider codes",
          "Status follow-up coordination notes for the policyholder",
        ],
        disclaimer:
          "Claim admissibility and settlement amounts are decided solely by The Oriental Insurance Company Ltd. and its designated TPA.",
        sort_order: 5,
      },
    ],
  },
  {
    slug: "galaxy-assistance",
    name: "Galaxy Insurance Advisory & Hospital Support",
    short_name: "Galaxy Advisory",
    category: "Customer Assistance",
    tagline: "Independent customer service desk for hospital verification, policy organization & general queries.",
    description:
      "Additional insurance support services managed by Galaxy Insurance. Administrators can add new providers and assistance categories from the Admin Dashboard at any time.",
    website_url: "",
    is_featured: false,
    sort_order: 3,
    services: [
      {
        slug: "galaxy-hospital-verification",
        title: "Network Hospital Verification Assistance",
        category: "Hospital Support",
        summary: "Need help confirming whether a listed hospital supports cashless billing under your specific policy?",
        description:
          "Our hospital support desk helps guide policyholders on verifying provider codes, TPA desks, and active insurer empanelment prior to planned admission.",
        assistance_points: [
          "Search over 10,800+ PAN India hospital records across States, Districts & Cities",
          "Report missing local hospitals for Admin review via Customer Profile",
          "Step-by-step guidance to verify active TPA cashless desk status",
        ],
        disclaimer:
          "Directory records do not guarantee universal cashless approval across every insurer or policy variant.",
        sort_order: 1,
      },
    ],
  },
];

async function main() {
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

    // 1. Seed Admin User & Optional Demo Customer Account
    const adminEmail =
      process.env.SEED_ADMIN_EMAIL || "admin@galaxyinsurance.in";
    const adminPlain =
      process.env.SEED_ADMIN_PASSWORD ||
      (process.env.NODE_ENV !== "production" ? "GalaxyAdmin@2026" : "");

    if (adminPlain) {
      const adminPassHash = await bcrypt.hash(adminPlain, 12);
      const adminUserRes = await client.query(
        `INSERT INTO users (email, password_hash, role, is_active)
         VALUES ($1, $2, 'admin', TRUE)
         ON CONFLICT (email) DO UPDATE SET
           role = 'admin',
           is_active = TRUE
         RETURNING id`,
        [adminEmail.toLowerCase(), adminPassHash]
      );
      const adminUserId = adminUserRes.rows[0].id;

      await client.query(
        `INSERT INTO admin_users (user_id, admin_code, full_name, department, designation)
         VALUES ($1, 'GALAXY-ADMIN-01', 'Galaxy Operations Administrator', 'Administration', 'Senior Operations Admin')
         ON CONFLICT (user_id) DO UPDATE SET full_name = EXCLUDED.full_name`,
        [adminUserId]
      );
    } else {
      console.warn(
        "[seed] SEED_ADMIN_PASSWORD not set in production; skipping admin user creation."
      );
    }

    const custPlain =
      process.env.SEED_CUSTOMER_PASSWORD ||
      (process.env.NODE_ENV !== "production" ? "GalaxyUser@2026" : "");

    if (custPlain) {
      const custPassHash = await bcrypt.hash(custPlain, 12);
      const custUserRes = await client.query(
        `INSERT INTO users (email, password_hash, role, is_active)
         VALUES ($1, $2, 'customer', TRUE)
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        ["customer@galaxyinsurance.in", custPassHash]
      );
      if (custUserRes.rows[0]) {
        const custUserId = custUserRes.rows[0].id;
        await client.query(
          `INSERT INTO customer_profiles (user_id, full_name, phone, city, district, state, pincode, preferred_contact_mode)
           VALUES ($1, 'Arun Kumar', '+91 98400 12345', 'Kumbakonam', 'Thanjavur', 'Tamil Nadu', '612001', 'phone')
           ON CONFLICT (user_id) DO NOTHING`,
          [custUserId]
        );
      }
    }

    // 2. Seed Insurance Providers & Services
    for (const p of PROVIDERS) {
      const pRes = await client.query(
        `INSERT INTO insurance_providers (slug, name, short_name, category, tagline, description, website_url, is_featured, is_active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, $9)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           short_name = EXCLUDED.short_name,
           category = EXCLUDED.category,
           tagline = EXCLUDED.tagline,
           description = EXCLUDED.description,
           website_url = EXCLUDED.website_url,
           is_featured = EXCLUDED.is_featured,
           sort_order = EXCLUDED.sort_order,
           updated_at = NOW()
         RETURNING id`,
        [
          p.slug,
          p.name,
          p.short_name,
          p.category,
          p.tagline,
          p.description,
          p.website_url,
          p.is_featured,
          p.sort_order,
        ]
      );
      const providerId = pRes.rows[0].id;

      for (const s of p.services) {
        await client.query(
          `INSERT INTO insurance_services (provider_id, slug, title, category, summary, description, assistance_points, disclaimer, is_active, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, TRUE, $9)
           ON CONFLICT (slug) DO UPDATE SET
             provider_id = EXCLUDED.provider_id,
             title = EXCLUDED.title,
             category = EXCLUDED.category,
             summary = EXCLUDED.summary,
             description = EXCLUDED.description,
             assistance_points = EXCLUDED.assistance_points,
             disclaimer = EXCLUDED.disclaimer,
             sort_order = EXCLUDED.sort_order,
             updated_at = NOW()`,
          [
            providerId,
            s.slug,
            s.title,
            s.category,
            s.summary,
            s.description,
            JSON.stringify(s.assistance_points),
            s.disclaimer,
            s.sort_order,
          ]
        );
      }
    }

    // 3. Seed Verified LIC Plans & Tabular Premium Rates
    for (const plan of LIC_PLANS) {
      const planRes = await client.query(
        `INSERT INTO lic_plans (
          plan_number, legacy_plan_number, uin, name, category, tagline, description,
          min_age, max_age, max_maturity_age, min_term, max_term, term_options, ppt_rule,
          min_sum_assured, sum_assured_step, bonus_rate_per_1000, bonus_slabs,
          fab_rate_per_1000, guaranteed_addition_per_1000, survival_benefit_rules,
          hsa_rebates, mode_rebates, gst_first_year_pct, gst_renewal_pct, gst_note,
          riders_supported, monthly_available, is_active
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb,
          $15, $16, $17, $18::jsonb,
          $19, $20, $21::jsonb,
          $22::jsonb, $23::jsonb, $24, $25, $26,
          $27::jsonb, $28, TRUE
        )
        ON CONFLICT (plan_number) DO UPDATE SET
          legacy_plan_number = EXCLUDED.legacy_plan_number,
          uin = EXCLUDED.uin,
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          tagline = EXCLUDED.tagline,
          description = EXCLUDED.description,
          min_age = EXCLUDED.min_age,
          max_age = EXCLUDED.max_age,
          max_maturity_age = EXCLUDED.max_maturity_age,
          min_term = EXCLUDED.min_term,
          max_term = EXCLUDED.max_term,
          term_options = EXCLUDED.term_options,
          ppt_rule = EXCLUDED.ppt_rule,
          min_sum_assured = EXCLUDED.min_sum_assured,
          sum_assured_step = EXCLUDED.sum_assured_step,
          bonus_rate_per_1000 = EXCLUDED.bonus_rate_per_1000,
          bonus_slabs = EXCLUDED.bonus_slabs,
          fab_rate_per_1000 = EXCLUDED.fab_rate_per_1000,
          guaranteed_addition_per_1000 = EXCLUDED.guaranteed_addition_per_1000,
          survival_benefit_rules = EXCLUDED.survival_benefit_rules,
          hsa_rebates = EXCLUDED.hsa_rebates,
          mode_rebates = EXCLUDED.mode_rebates,
          gst_first_year_pct = EXCLUDED.gst_first_year_pct,
          gst_renewal_pct = EXCLUDED.gst_renewal_pct,
          gst_note = EXCLUDED.gst_note,
          riders_supported = EXCLUDED.riders_supported,
          monthly_available = EXCLUDED.monthly_available,
          updated_at = NOW()
        RETURNING id`,
        [
          plan.plan_number,
          plan.legacy_plan_number,
          plan.uin,
          plan.name,
          plan.category,
          plan.tagline,
          plan.description,
          plan.min_age,
          plan.max_age,
          plan.max_maturity_age,
          plan.min_term,
          plan.max_term,
          JSON.stringify(plan.term_options),
          JSON.stringify(plan.ppt_rule),
          plan.min_sum_assured,
          plan.sum_assured_step,
          plan.bonus_rate_per_1000,
          JSON.stringify(plan.bonus_slabs),
          plan.fab_rate_per_1000,
          plan.guaranteed_addition_per_1000,
          JSON.stringify(plan.survival_benefit_rules),
          JSON.stringify(plan.hsa_rebates),
          JSON.stringify(plan.mode_rebates),
          plan.gst_first_year_pct,
          plan.gst_renewal_pct,
          plan.gst_note,
          JSON.stringify(plan.riders_supported),
          plan.monthly_available,
        ]
      );
      const planId = planRes.rows[0].id;

      for (const r of plan.rates) {
        await client.query(
          `INSERT INTO lic_premium_rates (plan_id, age, policy_term, ppt, rate_per_1000, source_note)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (plan_id, age, policy_term, ppt) DO UPDATE SET
             rate_per_1000 = EXCLUDED.rate_per_1000,
             source_note = EXCLUDED.source_note,
             updated_at = NOW()`,
          [planId, r.age, r.term, r.ppt, r.rate, r.note]
        );
      }
    }

    await client.query("COMMIT");
    console.log(
      `[seed] Seeded ${LIC_PLANS.length} LIC plans, ${PROVIDERS.length} insurance providers, admin@galaxyinsurance.in, and customer@galaxyinsurance.in successfully.`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});
