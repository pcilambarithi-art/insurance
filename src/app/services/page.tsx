import React from "react";
import { Briefcase } from "lucide-react";
import { query } from "@/lib/db";
import {
  ServicesCatalogClient,
  ProviderWithServices,
  ServiceItem,
} from "@/components/ServicesCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Insurance Services (LIC, Oriental & Advisory)",
  description:
    "Explore Galaxy Insurance assistance offerings across LIC, Oriental Insurance, and additional customer support services with dedicated enquiry forms.",
};

export default async function ServicesPage() {
  let providers: ProviderWithServices[] = [];
  try {
    const pRes = await query<Omit<ProviderWithServices, "services">>(
      `SELECT id, slug, name, short_name, category, tagline, description, website_url, is_featured
       FROM insurance_providers
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );
    const sRes = await query<ServiceItem>(
      `SELECT id, provider_id, slug, title, category, summary, description, assistance_points, disclaimer
       FROM insurance_services
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );
    providers = pRes.rows.map((p) => ({
      ...p,
      services: sRes.rows.filter((s) => s.provider_id === p.id),
    }));
  } catch (err) {
    console.error("[ServicesPage] Error loading services:", err);
  }

  return (
    <div className="animate-fade-up">
      <section className="bg-navy-architecture text-white py-12 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            <Briefcase className="w-4 h-4" />
            Policy &amp; Advisory Catalog
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            Insurance Services &amp; Assistance
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
            Structured support across LIC life assurance, Oriental Insurance
            general covers, policy renewals, maturity paperwork, and claims
            checklists. Submit an enquiry directly under any service below.
          </p>
        </div>
      </section>

      <ServicesCatalogClient providers={providers} />
    </div>
  );
}
