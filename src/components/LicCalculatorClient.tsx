"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Printer,
  Download,
  Send,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Calendar,
  TrendingUp,
  Info,
} from "lucide-react";
import { jsPDF } from "jspdf";
import {
  LicPlanConfig,
  LicCalculationResult,
  PaymentFrequency,
  resolvePlanPpt,
} from "@/lib/lic-calculator";
import { EnquiryForm } from "./EnquiryForm";
import { OFFICE_EMAIL, OFFICE_PHONE_DISPLAY } from "@/lib/site-config";

function formatINR(amount: number): string {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

function formatRsPdf(amount: number): string {
  return "Rs. " + Math.round(amount).toLocaleString("en-IN");
}

export function LicCalculatorClient({ plans }: { plans: LicPlanConfig[] }) {
  const [selectedPlanNo, setSelectedPlanNo] = useState(
    plans.find((p) => p.plan_number === "714")?.plan_number ||
      plans[0]?.plan_number ||
      "714"
  );

  const selectedPlan = useMemo(
    () => plans.find((p) => p.plan_number === selectedPlanNo) || plans[0],
    [plans, selectedPlanNo]
  );

  const [age, setAge] = useState(30);
  const [sumAssured, setSumAssured] = useState(500000);
  const [policyTerm, setPolicyTerm] = useState(20);
  const [pptChoice, setPptChoice] = useState(15);
  const [frequency, setFrequency] = useState<PaymentFrequency>("yearly");
  const [selectedRiders, setSelectedRiders] = useState<string[]>([]);
  const [includeLegacyGst, setIncludeLegacyGst] = useState(false);

  const [result, setResult] = useState<LicCalculationResult | null>(null);
  const [quoteNumber, setQuoteNumber] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showEnquiryBox, setShowEnquiryBox] = useState(false);

  // Sync valid defaults whenever plan changes
  function handlePlanSelect(planNo: string) {
    setSelectedPlanNo(planNo);
    const p = plans.find((item) => item.plan_number === planNo);
    if (!p) return;

    const clampedAge = Math.max(p.min_age, Math.min(p.max_age, age));
    setAge(clampedAge);
    setSumAssured((prev) => Math.max(p.min_sum_assured, prev));

    if (p.term_options && p.term_options.length > 0) {
      setPolicyTerm(p.term_options[Math.min(1, p.term_options.length - 1)]);
    } else if (p.ppt_rule.type === "fixed_ppt_choices") {
      const validPpt = p.ppt_rule.pptOptions?.[0] ?? 15;
      setPptChoice(validPpt);
      setPolicyTerm(Math.max(10, 100 - clampedAge));
    } else {
      const maxAllowedByMat = Math.max(
        p.min_term,
        Math.min(p.max_term, p.max_maturity_age - clampedAge)
      );
      setPolicyTerm(Math.min(Math.max(p.min_term, 20), maxAllowedByMat));
    }

    if (!p.monthly_available && frequency === "monthly") {
      setFrequency("quarterly");
    }
    setQuoteNumber(null);
  }

  const resolvedTerms = useMemo(() => {
    if (!selectedPlan) return { policyTerm: 20, ppt: 20 };
    return resolvePlanPpt(selectedPlan, age, policyTerm, pptChoice);
  }, [selectedPlan, age, policyTerm, pptChoice]);

  const runCalculation = useCallback(
    async (saveQuotation = false): Promise<{ resData: LicCalculationResult; qNo: string | null } | null> => {
      if (!selectedPlan) return null;
      setError("");
      setLoading(true);
      try {
        const response = await fetch("/api/lic/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planNumber: selectedPlan.plan_number,
            age: Number(age),
            sumAssured: Number(sumAssured),
            policyTerm: Number(resolvedTerms.policyTerm),
            ppt: Number(resolvedTerms.ppt),
            frequency,
            selectedRiders,
            includeLegacyGstComparison: includeLegacyGst,
            saveQuotation,
          }),
        });
        const json = await response.json();
        if (!response.ok) {
          setError(json.error || "Unable to compute LIC estimate.");
          return null;
        }
        setResult(json.result);
        if (json.quoteNumber) setQuoteNumber(json.quoteNumber);
        return { resData: json.result, qNo: json.quoteNumber ?? quoteNumber };
      } catch {
        setError("Network error while calculating premium.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [
      selectedPlan,
      age,
      sumAssured,
      resolvedTerms.policyTerm,
      resolvedTerms.ppt,
      frequency,
      selectedRiders,
      includeLegacyGst,
      quoteNumber,
    ]
  );

  // Compute on initial load & parameter updates cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      runCalculation(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [runCalculation]);

  async function handleDownloadPdf() {
    const calcOutcome = await runCalculation(true);
    const data = calcOutcome?.resData || result;
    if (!data) return;
    const refNo =
      calcOutcome?.qNo ||
      quoteNumber ||
      `GI-LIC-${data.plan.planNumber}-${Date.now().toString().slice(-6)}`;

    const doc = new jsPDF({ unit: "mm", format: "a4" });
    // Navy Header Bar
    doc.setFillColor(11, 27, 54);
    doc.rect(0, 0, 210, 32, "F");
    doc.setFillColor(212, 175, 55);
    doc.rect(0, 32, 210, 1.5, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("GALAXY INSURANCE", 14, 15);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(212, 175, 55);
    doc.text("LIC PREMIUM & MATURITY ESTIMATE QUOTATION", 14, 22);
    doc.setTextColor(220, 225, 235);
    doc.setFontSize(9);
    doc.text(`Ref: ${refNo}`, 196, 15, { align: "right" });
    doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 196, 22, {
      align: "right",
    });

    let y = 44;
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(
      `Plan ${data.plan.planNumber} (Legacy ${data.plan.legacyPlanNumber}) - ${data.plan.name}`,
      14,
      y
    );
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`UIN: ${data.plan.uin} | Category: ${data.plan.category}`, 14, y);

    // Input Parameters Box
    y += 7;
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, y, 182, 24, 2, 2, "FD");
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.text(`Entry Age: ${data.inputs.age} Years`, 18, y + 7);
    doc.text(
      `Maturity Age: ${data.inputs.maturityAge} Years`,
      105,
      y + 7
    );
    doc.text(
      `Basic Sum Assured: ${formatRsPdf(data.inputs.sumAssured)}`,
      18,
      y + 14
    );
    doc.text(
      `Policy Term: ${data.inputs.policyTerm} Yrs | PPT: ${data.inputs.ppt} Yrs`,
      105,
      y + 14
    );
    doc.text(
      `Tabular Rate: Rs. ${data.pricing.tabularRatePer1000.toFixed(2)} / Rs. 1,000 SA`,
      18,
      y + 21
    );
    doc.text(
      `HSA Rebate: Rs. ${data.pricing.hsaRebatePer1000.toFixed(2)} / Rs. 1,000 SA`,
      105,
      y + 21
    );

    // Premium Modes Table
    y += 33;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Estimated Premium Schedule Across Payment Modes", 14, y);
    y += 4;
    doc.setFillColor(11, 27, 54);
    doc.rect(14, y, 182, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8.5);
    doc.text("Payment Mode", 17, y + 5.5);
    doc.text("Base", 62, y + 5.5);
    doc.text("Riders", 90, y + 5.5);
    doc.text("GST", 118, y + 5.5);
    doc.text("First Yr Total", 142, y + 5.5);
    doc.text("Renewal Total", 171, y + 5.5);

    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    (["yearly", "half_yearly", "quarterly", "monthly"] as PaymentFrequency[]).forEach(
      (key, idx) => {
        const m = data.modes[key];
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(14, y, 182, 7.5, "F");
        }
        doc.text(m.label, 17, y + 5);
        doc.text(formatRsPdf(m.baseInstallment), 62, y + 5);
        doc.text(formatRsPdf(m.riderInstallment), 90, y + 5);
        doc.text(formatRsPdf(m.gstFirstYear), 118, y + 5);
        doc.text(formatRsPdf(m.totalFirstYearInstallment), 142, y + 5);
        doc.text(formatRsPdf(m.totalRenewalInstallment), 171, y + 5);
        y += 7.5;
      }
    );

    // Maturity & Benefit Estimates
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Estimated Outlay, Bonus & Maturity Summary", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const summaryRows = [
      [
        `Total Estimated Premium Outlay (${data.inputs.ppt} Yrs in ${data.selectedMode.label})`,
        formatRsPdf(data.totals.totalEstimatedOutlay),
      ],
      [
        "Sum Assured Payable at Maturity",
        formatRsPdf(data.benefits.maturitySumAssuredPortion),
      ],
      [
        `Estimated Simple Reversionary Bonus (@ Rs. ${data.benefits.bonusRatePer1000}/1000/yr)`,
        formatRsPdf(data.benefits.estimatedSimpleBonusTotal),
      ],
      [
        "Estimated Guaranteed Additions",
        formatRsPdf(data.benefits.estimatedGuaranteedAdditionsTotal),
      ],
      [
        "Estimated Final Additional Bonus (FAB)",
        formatRsPdf(data.benefits.estimatedFinalAdditionalBonus),
      ],
      [
        "Total Periodic Survival Benefits (if applicable)",
        formatRsPdf(data.benefits.totalSurvivalBenefits),
      ],
      [
        "FINAL ESTIMATED MATURITY AMOUNT",
        formatRsPdf(data.benefits.finalEstimatedMaturityAmount),
      ],
    ];

    summaryRows.forEach(([label, val], i) => {
      const isLast = i === summaryRows.length - 1;
      if (isLast) {
        doc.setFillColor(253, 248, 236);
        doc.rect(14, y - 1, 182, 8, "F");
        doc.setFont("helvetica", "bold");
      }
      doc.text(label, 17, y + 4.5);
      doc.text(val, 192, y + 4.5, { align: "right" });
      y += 8;
      if (isLast) doc.setFont("helvetica", "normal");
    });

    // Important Estimate Disclaimer Footer
    y += 8;
    doc.setDrawColor(198, 151, 56);
    doc.setFillColor(253, 248, 236);
    doc.roundedRect(14, y, 182, 26, 2, 2, "FD");
    doc.setFontSize(8.2);
    doc.setTextColor(11, 27, 54);
    const wrapped = doc.splitTextToSize(
      `ESTIMATE NOTICE: ${data.disclaimer} GST Rule Note: ${data.pricing.gstNote}`,
      174
    );
    doc.text(wrapped, 18, y + 6);

    doc.text(
      `Prepared via GALAXY INSURANCE (${OFFICE_EMAIL} | ${OFFICE_PHONE_DISPLAY})`,
      14,
      284
    );

    doc.save(`Galaxy-LIC-${data.plan.planNumber}-${refNo}.pdf`);
  }

  if (!selectedPlan) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-slate-500">
        No active LIC plans found in the database.
      </div>
    );
  }

  const maxTermForAge =
    selectedPlan.ppt_rule.type === "fixed_ppt_choices"
      ? Math.max(10, 100 - age)
      : Math.min(selectedPlan.max_term, selectedPlan.max_maturity_age - age);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Estimate Disclosure */}
      <div className="no-print rounded-2xl bg-[#FDF8EC] border border-[#C69738]/50 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#0B1B36]">
        <AlertTriangle className="w-5 h-5 text-[#C69738] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Estimate Notice:</strong> Premium and maturity outputs are
          indicative estimates computed from verified LIC brochure tabular rates
          stored in the Galaxy Insurance database. Results are{" "}
          <strong>not an official LIC quotation</strong>; bonuses depend on future
          LIC declarations and final underwriting applies.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Plan & Policy Parameter Form */}
        <div className="no-print lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#0B1B36] px-6 py-4 text-white flex items-center justify-between border-b border-[#C69738]/40">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-bold text-base">Configure LIC Plan Inputs</h2>
            </div>
            <span className="font-mono-code text-xs px-2.5 py-0.5 rounded bg-white/10 text-[#D4AF37]">
              Plan {selectedPlan.plan_number}
            </span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Plan Selector */}
            <div>
              <label
                htmlFor="lic-plan-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] mb-1.5"
              >
                1. Select LIC Plan ({plans.length} Plans)
              </label>
              <select
                id="lic-plan-select"
                value={selectedPlanNo}
                onChange={(e) => handlePlanSelect(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-[#0B1B36] focus:outline-none focus:border-[#C69738]"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.plan_number}>
                    Plan {p.plan_number} (Legacy {p.legacy_plan_number}) &mdash;{" "}
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                <strong className="text-[#0B1B36]">{selectedPlan.category}</strong>{" "}
                &bull; UIN: <span className="font-mono-code">{selectedPlan.uin}</span>
                <br />
                {selectedPlan.tagline}
              </p>
            </div>

            {/* Entry Age */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="lic-age"
                  className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]"
                >
                  2. Customer Age (Years)
                </label>
                <span className="text-xs text-slate-500">
                  Allowed: {selectedPlan.min_age} &ndash; {selectedPlan.max_age} yrs
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={selectedPlan.min_age}
                  max={selectedPlan.max_age}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="flex-1 accent-[#0B1B36]"
                />
                <input
                  id="lic-age"
                  type="number"
                  min={selectedPlan.min_age}
                  max={selectedPlan.max_age}
                  value={age}
                  onChange={(e) =>
                    setAge(
                      Math.max(
                        0,
                        Math.min(80, Number.parseInt(e.target.value || "0", 10))
                      )
                    )
                  }
                  className="w-20 px-3 py-2 rounded-xl border border-slate-300 text-center font-bold text-sm text-[#0B1B36] focus:outline-none focus:border-[#C69738]"
                />
              </div>
            </div>

            {/* Sum Assured */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="lic-sa"
                  className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]"
                >
                  3. Basic Sum Assured (₹)
                </label>
                <span className="text-xs text-slate-500">
                  Min: {formatINR(selectedPlan.min_sum_assured)}
                </span>
              </div>
              <input
                id="lic-sa"
                type="number"
                step={selectedPlan.sum_assured_step || 5000}
                min={selectedPlan.min_sum_assured}
                value={sumAssured}
                onChange={(e) =>
                  setSumAssured(Number.parseInt(e.target.value || "0", 10) || 0)
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-sm text-[#0B1B36] focus:outline-none focus:border-[#C69738]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[200000, 500000, 1000000, 2500000, 5000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSumAssured(preset)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors border ${
                      sumAssured === preset
                        ? "bg-[#0B1B36] text-[#D4AF37] border-[#0B1B36]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {preset >= 100000
                      ? `₹${preset / 100000}L`
                      : formatINR(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Policy Term & PPT */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="lic-term"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] mb-1.5"
                >
                  4. Policy Term (Yrs)
                </label>
                {selectedPlan.ppt_rule.type === "fixed_ppt_choices" ? (
                  <input
                    id="lic-term"
                    type="text"
                    readOnly
                    value={`${Math.max(10, 100 - age)} Yrs (Till Age 100)`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700"
                  />
                ) : selectedPlan.term_options &&
                  selectedPlan.term_options.length > 0 ? (
                  <select
                    id="lic-term"
                    value={policyTerm}
                    onChange={(e) => setPolicyTerm(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#0B1B36] focus:outline-none focus:border-[#C69738]"
                  >
                    {selectedPlan.term_options.map((t) => (
                      <option key={t} value={t}>
                        {t} Years
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="lic-term"
                    type="number"
                    min={selectedPlan.min_term}
                    max={Math.max(selectedPlan.min_term, maxTermForAge)}
                    value={policyTerm}
                    onChange={(e) =>
                      setPolicyTerm(Number.parseInt(e.target.value || "0", 10))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1B36] focus:outline-none focus:border-[#C69738]"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="lic-ppt"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] mb-1.5"
                >
                  5. Premium Paying Term
                </label>
                {selectedPlan.ppt_rule.type === "fixed_ppt_choices" ? (
                  <select
                    id="lic-ppt"
                    value={pptChoice}
                    onChange={(e) => setPptChoice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#0B1B36] focus:outline-none focus:border-[#C69738]"
                  >
                    {(selectedPlan.ppt_rule.pptOptions || [15, 20, 25, 30]).map(
                      (pOpt) => (
                        <option key={pOpt} value={pOpt}>
                          {pOpt} Years (Max Entry Age {70 - pOpt})
                        </option>
                      )
                    )}
                  </select>
                ) : (
                  <input
                    id="lic-ppt"
                    type="text"
                    readOnly
                    value={`${resolvedTerms.ppt} Years`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-700"
                  />
                )}
              </div>
            </div>

            {/* Premium Payment Frequency */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] mb-1.5">
                6. Premium Payment Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { k: "yearly", label: "Yearly" },
                    { k: "half_yearly", label: "Half-Yearly" },
                    { k: "quarterly", label: "Quarterly" },
                    { k: "monthly", label: "Monthly (NACH)" },
                  ] as const
                ).map((m) => {
                  const disabled =
                    m.k === "monthly" && !selectedPlan.monthly_available;
                  return (
                    <button
                      key={m.k}
                      type="button"
                      disabled={disabled}
                      onClick={() => setFrequency(m.k)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        disabled
                          ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                          : frequency === m.k
                            ? "bg-[#0B1B36] text-[#D4AF37] border-[#0B1B36]"
                            : "bg-white text-slate-700 border-slate-300 hover:border-[#0B1B36]"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Riders */}
            {selectedPlan.riders_supported &&
              selectedPlan.riders_supported.length > 0 && (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] mb-1.5">
                    7. Optional Riders
                  </span>
                  <div className="space-y-2">
                    {selectedPlan.riders_supported.map((rider) => {
                      const checked = selectedRiders.includes(rider.code);
                      return (
                        <label
                          key={rider.code}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? "bg-[#FDF8EC] border-[#C69738]"
                              : "bg-slate-50 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setSelectedRiders((prev) =>
                                e.target.checked
                                  ? [...prev, rider.code]
                                  : prev.filter((c) => c !== rider.code)
                              );
                            }}
                            className="mt-1 accent-[#0B1B36]"
                          />
                          <div className="text-xs">
                            <div className="font-bold text-[#0B1B36]">
                              {rider.name}
                            </div>
                            <div className="text-slate-600 mt-0.5">
                              {rider.description}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* GST Comparison Checkbox */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLegacyGst}
                  onChange={(e) => setIncludeLegacyGst(e.target.checked)}
                  className="mt-0.5 accent-[#0B1B36]"
                />
                <span>
                  Show illustrative comparison with pre-Sept 2025 composite GST
                  (4.5% Yr 1 / 2.25% Renewal) instead of current 0% GST rate
                </span>
              </label>

              <button
                type="button"
                disabled={loading}
                onClick={() => runCalculation(false)}
                className="w-full py-3 px-4 rounded-xl bg-[#0B1B36] hover:bg-[#13294B] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Calculator className="w-4 h-4 text-[#D4AF37]" />
                {loading ? "Calculating..." : "Calculate LIC Premium Estimate"}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Full Breakdown, 4 Modes, Maturity & Action Controls */}
        <div className="lg:col-span-7 space-y-6 print-container">
          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <strong>Input Validation Notice:</strong> {error}
              </div>
            </div>
          )}

          {result && (
            <>
              {/* Header Highlight Card + Print/PDF/Enquiry Action Bar */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-[#0B1B36] px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C69738]/40">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#D4AF37] font-bold uppercase tracking-wider">
                      <Shield className="w-4 h-4" />
                      ESTIMATE ONLY &bull; Plan {result.plan.planNumber} (Legacy{" "}
                      {result.plan.legacyPlanNumber})
                      {quoteNumber && (
                        <span className="px-2 py-0.5 rounded bg-white/15 font-mono-code">
                          {quoteNumber}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
                      {result.plan.name}
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Age {result.inputs.age} yrs &bull; Basic SA{" "}
                      {formatINR(result.inputs.sumAssured)} &bull; Policy Term{" "}
                      {result.inputs.policyTerm} yrs &bull; PPT {result.inputs.ppt}{" "}
                      yrs &bull; Maturity at Age {result.inputs.maturityAge}
                    </p>
                  </div>

                  <div className="bg-white/10 border border-[#D4AF37]/40 rounded-xl px-4 py-3 text-right shrink-0">
                    <div className="text-[11px] uppercase tracking-wider text-slate-300">
                      Selected ({result.selectedMode.label})
                    </div>
                    <div className="text-2xl font-bold text-[#D4AF37]">
                      {formatINR(result.selectedMode.totalFirstYearInstallment)}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Renewal:{" "}
                      {formatINR(result.selectedMode.totalRenewalInstallment)}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="no-print px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-[#0B1B36] hover:bg-slate-100"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#C69738]" />
                    Print Calculation
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C69738] text-[#0B1B36] text-xs font-bold hover:bg-[#b5872c]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF Quotation
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowEnquiryBox((p) => !p)}
                    className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold hover:bg-[#13294B]"
                  >
                    <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {showEnquiryBox
                      ? "Hide Enquiry Form"
                      : "Request Representative Assistance"}
                  </button>
                </div>

                {/* All 4 Payment Mode Installments Side by Side */}
                <div className="p-6 space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1B36] mb-3 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#C69738]" />
                      Estimated Premium Across All Payment Modes
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                      {(
                        [
                          "yearly",
                          "half_yearly",
                          "quarterly",
                          "monthly",
                        ] as PaymentFrequency[]
                      ).map((modeKey) => {
                        const m = result.modes[modeKey];
                        const isSelected = modeKey === result.inputs.selectedFrequency;
                        const disabled =
                          modeKey === "monthly" && !selectedPlan.monthly_available;
                        return (
                          <div
                            key={modeKey}
                            className={`rounded-xl p-3.5 border transition-all ${
                              disabled
                                ? "bg-slate-50 border-slate-200 opacity-60"
                                : isSelected
                                  ? "bg-[#FDF8EC] border-[#C69738] ring-1 ring-[#C69738]"
                                  : "bg-white border-slate-200"
                            }`}
                          >
                            <div className="text-xs font-bold text-[#1E3A5F]">
                              {m.label}
                            </div>
                            <div className="text-xl font-bold text-[#0B1B36] mt-1">
                              {disabled ? "N/A" : formatINR(m.totalFirstYearInstallment)}
                            </div>
                            {!disabled && (
                              <div className="text-[11px] text-slate-600 mt-1 space-y-0.5">
                                <div>Base: {formatINR(m.baseInstallment)}</div>
                                {m.riderInstallment > 0 && (
                                  <div>Rider: {formatINR(m.riderInstallment)}</div>
                                )}
                                <div>
                                  GST ({result.pricing.gstFirstYearPct}%):{" "}
                                  {formatINR(m.gstFirstYear)}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pricing & Rebate Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100">
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1B36]">
                        Premium Calculation Breakdown
                      </h3>
                      <dl className="space-y-2 text-xs sm:text-sm">
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <dt className="text-slate-600">Tabular Rate (per ₹1,000 SA)</dt>
                          <dd className="font-mono-code font-bold text-[#0B1B36]">
                            ₹{result.pricing.tabularRatePer1000.toFixed(2)}
                          </dd>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <dt className="text-slate-600">Gross Annual Tabular Premium</dt>
                          <dd className="font-semibold">
                            {formatINR(result.pricing.grossAnnualTabularPremium)}
                          </dd>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <dt className="text-slate-600">
                            High Sum Assured Rebate (₹{result.pricing.hsaRebatePer1000}/1000)
                          </dt>
                          <dd className="font-semibold text-emerald-700">
                            &minus; {formatINR(result.pricing.hsaRebateAmount)}
                          </dd>
                        </div>
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <dt className="text-slate-600">Optional Riders (Annual)</dt>
                          <dd className="font-semibold">
                            {formatINR(result.pricing.riderAnnualCost)}
                          </dd>
                        </div>
                        <div className="flex justify-between py-1">
                          <dt className="text-slate-600">
                            Total Estimated Premium Paid ({result.inputs.ppt} Yrs)
                          </dt>
                          <dd className="font-bold text-[#0B1B36]">
                            {formatINR(result.totals.totalEstimatedOutlay)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {/* Maturity, Bonus & Survival Benefits */}
                    <div className="space-y-2.5">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1B36] flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-[#C69738]" />
                        Estimated Maturity &amp; Bonus Projection
                      </h3>
                      <dl className="space-y-2 text-xs sm:text-sm">
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <dt className="text-slate-600">Sum Assured at Maturity</dt>
                          <dd className="font-semibold">
                            {formatINR(result.benefits.maturitySumAssuredPortion)}
                          </dd>
                        </div>
                        {result.benefits.estimatedSimpleBonusTotal > 0 && (
                          <div className="flex justify-between py-1 border-b border-slate-100">
                            <dt className="text-slate-600">
                              Est. Reversionary Bonus (₹{result.benefits.bonusRatePer1000}/1000/yr)
                            </dt>
                            <dd className="font-semibold">
                              {formatINR(result.benefits.estimatedSimpleBonusTotal)}
                            </dd>
                          </div>
                        )}
                        {result.benefits.estimatedGuaranteedAdditionsTotal > 0 && (
                          <div className="flex justify-between py-1 border-b border-slate-100">
                            <dt className="text-slate-600">
                              Guaranteed Additions (Policy Term {result.inputs.policyTerm}y)
                            </dt>
                            <dd className="font-semibold text-emerald-700">
                              {formatINR(result.benefits.estimatedGuaranteedAdditionsTotal)}
                            </dd>
                          </div>
                        )}
                        {result.benefits.estimatedFinalAdditionalBonus > 0 && (
                          <div className="flex justify-between py-1 border-b border-slate-100">
                            <dt className="text-slate-600">
                              Est. Final Additional Bonus (FAB)
                            </dt>
                            <dd className="font-semibold">
                              {formatINR(result.benefits.estimatedFinalAdditionalBonus)}
                            </dd>
                          </div>
                        )}
                        {result.benefits.totalSurvivalBenefits > 0 && (
                          <div className="flex justify-between py-1 border-b border-slate-100">
                            <dt className="text-slate-600">
                              Total Survival Benefits ({result.benefits.survivalBenefits.length} payouts)
                            </dt>
                            <dd className="font-semibold text-[#9A7223]">
                              {formatINR(result.benefits.totalSurvivalBenefits)}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between items-center p-3 rounded-xl bg-[#FDF8EC] border border-[#C69738]/50 mt-2">
                          <dt className="font-bold text-[#0B1B36]">
                            Final Estimated Maturity Benefit
                          </dt>
                          <dd className="text-lg font-bold text-[#0B1B36]">
                            {formatINR(result.benefits.finalEstimatedMaturityAmount)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  {/* Survival Schedule if applicable */}
                  {result.benefits.survivalBenefits.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 space-y-2.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B1B36]">
                        Periodic Survival Benefit Schedule
                      </h4>
                      <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-600 uppercase">
                            <tr>
                              <th className="py-2 px-3">Policy Year</th>
                              <th className="py-2 px-3">Age</th>
                              <th className="py-2 px-3">Benefit Description</th>
                              <th className="py-2 px-3 text-right">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {result.benefits.survivalBenefits.map((sb) => (
                              <tr key={sb.policyYear}>
                                <td className="py-2 px-3 font-semibold">
                                  Year {sb.policyYear}
                                </td>
                                <td className="py-2 px-3">{sb.ageAtPayout} yrs</td>
                                <td className="py-2 px-3 text-slate-600">{sb.label}</td>
                                <td className="py-2 px-3 text-right font-bold text-[#0B1B36]">
                                  {formatINR(sb.amount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Special Post-Maturity Benefit Note */}
                  {result.benefits.postMaturityBenefitNote && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{result.benefits.postMaturityBenefitNote}</span>
                    </div>
                  )}

                  {/* Rate Source & GST Footnote */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#C69738] shrink-0 mt-0.5" />
                      <span>
                        <strong>Rate Source:</strong> {result.pricing.rateSourceNote}.{" "}
                        {result.pricing.gstNote}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Enquiry Submission Panel with Snapshot */}
              {showEnquiryBox && (
                <div className="no-print bg-white rounded-2xl border-2 border-[#C69738] p-6 shadow-lg space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-[#0B1B36]">
                      Submit LIC Quotation Enquiry to Galaxy
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Your Plan {result.plan.planNumber} estimate parameters will be
                      attached automatically for representative assistance.
                    </p>
                  </div>
                  <EnquiryForm
                    defaultProvider="LIC"
                    defaultService={`LIC Plan ${result.plan.planNumber} (${result.plan.name})`}
                    defaultSubject={`LIC Plan ${result.plan.planNumber} Assistance - Age ${result.inputs.age}, SA ${formatINR(result.inputs.sumAssured)}, Term ${result.inputs.policyTerm}y`}
                    defaultMessage={`Please provide an official illustration & proposal assistance for LIC ${result.plan.name} (Plan ${result.plan.planNumber}), Age ${result.inputs.age}, Sum Assured ${formatINR(result.inputs.sumAssured)}, Policy Term ${result.inputs.policyTerm} yrs / PPT ${result.inputs.ppt} yrs (${result.selectedMode.label}).`}
                    calculatorSnapshot={{
                      planNumber: result.plan.planNumber,
                      planName: result.plan.name,
                      age: result.inputs.age,
                      sumAssured: result.inputs.sumAssured,
                      policyTerm: result.inputs.policyTerm,
                      ppt: result.inputs.ppt,
                      frequency: result.inputs.selectedFrequency,
                      selectedInstallment: result.selectedMode.totalFirstYearInstallment,
                      estimatedMaturity: result.benefits.finalEstimatedMaturityAmount,
                    }}
                    compact
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
