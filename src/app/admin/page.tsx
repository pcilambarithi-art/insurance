import React from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard",
  description:
    "Galaxy Insurance Administrative Dashboard for Hospital Verification, Directory CRUD, LIC Plan Configuration, Customer Enquiries & Audit Logs.",
};

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== "admin") {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-red-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#0B1B36]">
            Administrator Access Required (403)
          </h1>
          <p className="text-sm text-slate-600">
            Your account (<strong>{session.email}</strong>) has customer role
            permissions. Only authorized Galaxy Insurance administrators can access
            the Operations Dashboard.
          </p>
          <Link
            href="/profile"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#0B1B36] text-white text-xs font-bold"
          >
            Return to Customer Profile
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <section className="bg-navy-architecture text-white py-10 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <LayoutDashboard className="w-4 h-4" />
              Role-Based Operations Console
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Galaxy Insurance Admin Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Review customer hospital submissions, maintain 10,891+ network
              records, manage LIC plans &amp; services, and track audit logs.
            </p>
          </div>
          <div className="text-xs px-3.5 py-2 rounded-xl bg-[#D4AF37] text-[#0B1B36] font-bold">
            ADMIN: {session.email}
          </div>
        </div>
      </section>

      <AdminDashboardClient />
    </div>
  );
}
