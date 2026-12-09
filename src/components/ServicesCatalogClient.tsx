"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Shield,
  HeartPulse,
  Briefcase,
  Calculator,
  CheckCircle2,
  MessageSquare,
  X,
  Info,
} from "lucide-react";
import { EnquiryForm } from "./EnquiryForm";

export interface ServiceItem {
  id: number;
  provider_id: number;
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  assistance_points: string[];
  disclaimer: string;
}

export interface ProviderWithServices {
  id: number;
  slug: string;
  name: string;
  short_name: string;
  category: string;
  tagline: string;
  description: string;
  website_url: string;
  is_featured: boolean;
  services: ServiceItem[];
}

export function ServicesCatalogClient({
  providers,
}: {
  providers: ProviderWithServices[];
}) {
  const [activeEnquiry, setActiveEnquiry] = useState<{
    providerName: string;
    serviceName: string;
    serviceId: number;
  } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const enquiryModal =
    activeEnquiry && mounted
      ? createPortal(
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
              <div className="bg-[#0B1B36] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-[#C69738]/40 shrink-0">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#D4AF37] font-bold">
                    {activeEnquiry.providerName}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold leading-snug">
                    {activeEnquiry.serviceName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveEnquiry(null)}
                  aria-label="Close enquiry modal"
                  className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 sm:p-6 overflow-y-auto flex-1">
                <EnquiryForm
                  serviceId={activeEnquiry.serviceId}
                  defaultProvider={activeEnquiry.providerName}
                  defaultService={activeEnquiry.serviceName}
                  defaultSubject={`Enquiry: ${activeEnquiry.serviceName}`}
                  compact
                />
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Section Anchor Pills */}
      <div className="flex flex-wrap items-center gap-2.5">
        {providers.map((p) => (
          <a
            key={p.id}
            href={`#${p.slug}`}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0B1B36] text-xs sm:text-sm font-semibold text-[#0B1B36] shadow-xs transition-all"
          >
            {p.short_name} ({p.services.length})
          </a>
        ))}
        <Link
          href="/lic-calculator"
          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1B36] text-[#D4AF37] text-xs sm:text-sm font-bold hover:bg-[#13294B]"
        >
          <Calculator className="w-4 h-4" />
          Open LIC Premium Calculator
        </Link>
      </div>

      {/* Inline Sticky / Modal Enquiry Panel when a Service Enquiry is opened */}
      {enquiryModal}

      {/* Providers & Their Dedicated Service Cards */}
      {providers.map((provider) => {
        const isLic = provider.slug === "lic";
        const isOriental = provider.slug === "oriental-insurance";
        const IconComp = isLic ? Shield : isOriental ? HeartPulse : Briefcase;

        return (
          <section
            key={provider.id}
            id={provider.slug}
            className="scroll-mt-24 space-y-6"
          >
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-3xl">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0B1B36] text-[#D4AF37] flex items-center justify-center shrink-0">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#C69738]">
                      {provider.category}
                    </span>
                    <h2 className="font-display text-2xl font-bold text-[#0B1B36]">
                      {provider.name}
                    </h2>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#1E3A5F]">
                  {provider.tagline}
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {provider.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                {isLic && (
                  <Link
                    href="/lic-calculator"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C69738] text-[#0B1B36] font-bold text-xs uppercase tracking-wider hover:bg-[#b5882c]"
                  >
                    <Calculator className="w-4 h-4" />
                    Calculate LIC Premium
                  </Link>
                )}
                {isOriental && (
                  <Link
                    href="/hospitals"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FDF8EC] border border-[#C69738] text-[#0B1B36] font-bold text-xs uppercase tracking-wider hover:bg-[#f7eccb]"
                  >
                    Find Network Hospitals
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {provider.services.map((svc) => (
                <div
                  key={svc.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#1E3A5F]">
                      {svc.category}
                    </span>
                    <h3 className="text-lg font-bold text-[#0B1B36] leading-snug">
                      {svc.title}
                    </h3>
                    {svc.summary && (
                      <p className="text-xs font-semibold text-[#9A7223]">
                        {svc.summary}
                      </p>
                    )}
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {svc.description}
                    </p>

                    {Array.isArray(svc.assistance_points) &&
                      svc.assistance_points.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {svc.assistance_points.map((pt, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 text-xs text-slate-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#C69738] shrink-0 mt-0.5" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                  </div>

                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    {svc.disclaimer && (
                      <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{svc.disclaimer}</span>
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setActiveEnquiry({
                          providerName: provider.short_name,
                          serviceName: svc.title,
                          serviceId: svc.id,
                        })
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0B1B36] hover:bg-[#13294B] text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
                      Enquire About This Service
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
