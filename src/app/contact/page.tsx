import React from "react";
import { Mail, MapPin, Phone, Clock, ShieldCheck } from "lucide-react";
import { EnquiryForm } from "@/components/EnquiryForm";
import { OFFICE_EMAIL, OFFICE_PHONE_DISPLAY, OFFICE_PHONE_HREF } from "@/lib/site-config";

export const metadata = {
  title: "Contact Galaxy Insurance",
  description:
    "Reach the Galaxy Insurance customer support desk for LIC enquiries, Oriental Insurance assistance, renewals, or hospital directory support.",
};

export default function ContactPage() {
  return (
    <div className="animate-fade-up">
      <section className="bg-navy-architecture text-white py-12 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            Customer Support Desk
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            Contact GALAXY INSURANCE
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
            Send an enquiry for LIC policy assistance, Oriental Insurance health or
            motor renewals, claims documentation help, or network hospital queries.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <h2 className="text-lg font-bold text-[#0B1B36]">
                Direct Assistance Channels
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF8EC] border border-[#C69738]/30 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-[#C69738]" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B1B36]">Phone Helpline</div>
                    <a
                      href={OFFICE_PHONE_HREF}
                      className="text-slate-600 hover:text-[#0B1B36] font-medium"
                    >
                      {OFFICE_PHONE_DISPLAY}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF8EC] border border-[#C69738]/30 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-[#C69738]" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B1B36]">Support Email</div>
                    <div className="text-slate-600">{OFFICE_EMAIL}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF8EC] border border-[#C69738]/30 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-[#C69738]" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B1B36]">Service Hours</div>
                    <div className="text-slate-600">
                      Monday – Saturday, 9:30 AM – 6:30 PM IST
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF8EC] border border-[#C69738]/30 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-[#C69738]" />
                  </div>
                  <div>
                    <div className="font-bold text-[#0B1B36]">Service Region</div>
                    <div className="text-slate-600">
                      Tamil Nadu &amp; PAN India Customer Policy Assistance
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#0B1B36] text-white rounded-2xl p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[#D4AF37] font-bold text-sm">
                <ShieldCheck className="w-5 h-5" />
                Enquiry Tracking Privacy
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                If you log in before submitting an enquiry, your request is linked
                privately to your Customer Profile so you can track admin review
                updates step by step. Customer details are never made public.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-[#0B1B36] mb-1">
              Send an Insurance Enquiry
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Provide your contact details and question below. A Galaxy
              representative will respond promptly.
            </p>
            <EnquiryForm
              defaultProvider="Galaxy Insurance"
              defaultService="Contact Desk Enquiry"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
