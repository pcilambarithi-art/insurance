"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Send, AlertCircle } from "lucide-react";

interface EnquiryFormProps {
  defaultProvider?: string;
  defaultService?: string;
  serviceId?: number | null;
  defaultSubject?: string;
  defaultMessage?: string;
  calculatorSnapshot?: Record<string, unknown> | null;
  compact?: boolean;
  onSubmitted?: (enquiryId: number) => void;
}

export function EnquiryForm({
  defaultProvider = "Galaxy Insurance",
  defaultService = "General Insurance Enquiry",
  serviceId = null,
  defaultSubject = "",
  defaultMessage = "",
  calculatorSnapshot = null,
  compact = false,
  onSubmitted,
}: EnquiryFormProps) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState(defaultMessage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.user) return;
        setCustomerName((prev) => prev || data.user.fullName || "");
        setEmail((prev) => prev || data.user.email || "");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (defaultSubject) setSubject(defaultSubject);
  }, [defaultSubject]);

  useEffect(() => {
    if (defaultMessage) setMessage(defaultMessage);
  }, [defaultMessage]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          providerName: defaultProvider,
          serviceName: defaultService,
          customerName,
          phone,
          email,
          city,
          subject: subject || defaultService,
          message,
          calculatorSnapshot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to submit enquiry.");
        return;
      }
      setSubmittedId(json.enquiry.id);
      if (onSubmitted) onSubmitted(json.enquiry.id);
    } catch {
      setError("Network error while submitting enquiry.");
    } finally {
      setLoading(false);
    }
  }

  if (submittedId !== null) {
    return (
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-emerald-950 space-y-2">
        <div className="flex items-center gap-2 font-bold text-emerald-800">
          <CheckCircle2 className="w-5 h-5" />
          Enquiry Received (Ref #{submittedId})
        </div>
        <p className="text-sm text-emerald-800">
          Thank you. Your {defaultService} request has been recorded in the
          Galaxy Insurance assistance queue. Sign in to your Customer Profile to
          track live status updates anytime.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmittedId(null);
            setMessage("");
          }}
          className="mt-2 inline-flex items-center px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
        >
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? "sm:grid-cols-2" : "md:grid-cols-2"} gap-3.5`}>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
            Phone Number *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
            City / Place
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., Kumbakonam, Chennai"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
          Subject
        </label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={defaultService}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
          How Can Galaxy Assist You? *
        </label>
        <textarea
          required
          rows={compact ? 3 : 4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share policy plan, renewal requirement, family cover query, or hospital verification needs..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0B1B36] hover:bg-[#13294B] text-white font-semibold text-sm border border-[#C69738]/40 transition-all disabled:opacity-60"
      >
        <Send className="w-4 h-4 text-[#D4AF37]" />
        {loading ? "Submitting Enquiry..." : "Submit Enquiry to Galaxy"}
      </button>
    </form>
  );
}
