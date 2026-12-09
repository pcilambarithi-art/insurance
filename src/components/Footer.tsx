import React from "react";
import Link from "next/link";
import { Building2, Calculator, Mail, MapPin, Phone, ShieldAlert } from "lucide-react";
import { OFFICE_EMAIL, OFFICE_PHONE_DISPLAY, OFFICE_PHONE_HREF } from "@/lib/site-config";

export function Footer() {
  return (
    <footer className="bg-[#0B1B36] text-slate-300 border-t border-[#C69738]/30 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Summary */}
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white tracking-tight">
                GALAXY <span className="text-[#D4AF37]">INSURANCE</span>
              </h2>
              <p className="text-xs uppercase tracking-widest text-[#D4AF37]/80 mt-0.5">
                Insurance Services &amp; Customer Assistance
              </p>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Dedicated customer support across India for LIC life insurance
              assistance, Oriental Insurance health &amp; motor enquiries,
              premium estimation, and PAN India network hospital lookup.
            </p>
          </div>

          {/* Core Tools & Navigation */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Quick Navigation
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="hover:text-[#D4AF37] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#D4AF37] transition-colors">
                  About Galaxy Insurance
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#D4AF37] transition-colors">
                  Insurance Services (LIC &amp; Oriental)
                </Link>
              </li>
              <li>
                <Link
                  href="/lic-calculator"
                  className="inline-flex items-center gap-1.5 text-[#D4AF37] hover:underline"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  LIC Premium Calculator
                </Link>
              </li>
              <li>
                <Link
                  href="/hospitals"
                  className="inline-flex items-center gap-1.5 text-[#D4AF37] hover:underline"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  PAN India Hospital Finder
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Portal & Enquiries */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Customer Portal
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/register" className="hover:text-[#D4AF37] transition-colors">
                  Create Customer Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#D4AF37] transition-colors">
                  Customer / Admin Sign In
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[#D4AF37] transition-colors">
                  My Enquiries &amp; Profile
                </Link>
              </li>
              <li>
                <Link href="/profile#add-hospital" className="hover:text-[#D4AF37] transition-colors">
                  Add New Hospital Submission
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#D4AF37] transition-colors">
                  Contact Support Desk
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Assistance Desk
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  <a href={OFFICE_PHONE_HREF} className="hover:text-[#D4AF37] transition-colors">
                    {OFFICE_PHONE_DISPLAY}
                  </a>{" "}
                  (Mon–Sat, 9:30 AM – 6:30 PM IST)
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{OFFICE_EMAIL}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  Galaxy Insurance Customer Care Desk, Tamil Nadu &amp; PAN India
                  Service Support
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Truthful Disclaimers */}
        <div className="mt-10 pt-6 border-t border-white/10 text-xs text-slate-400 space-y-2 leading-relaxed">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <p>
              <strong className="text-slate-200">Important Advisory Notice:</strong>{" "}
              LIC premium and maturity figures generated by the Galaxy Insurance
              calculator are indicative estimates based on verified plan brochure
              rates and admin-configurable bonus assumptions, and do not
              constitute official LIC quotations. Hospital records imported into
              the Network Hospital Finder represent directory reference data and
              do not imply automatic cashless approval across every insurer or
              policy plan; actual network cashless eligibility must always be
              verified directly with your insurer / TPA prior to admission.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-slate-500">
            <p>&copy; {new Date().getFullYear()} GALAXY INSURANCE. All rights reserved.</p>
            <p>Built for PAN India Policyholders &amp; Customer Assistance</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
