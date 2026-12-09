import React from "react";
import { redirect } from "next/navigation";
import { UserCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  CustomerProfileClient,
  CustomerProfileData,
  EnquiryRecord,
  HospitalSubmissionRecord,
  SavedQuotationRecord,
} from "@/components/CustomerProfileClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Customer Profile & Portal",
  description:
    "Manage your Galaxy Insurance profile, track submitted enquiries, and submit new hospitals for directory approval.",
};

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const profileRes = await query<CustomerProfileData>(
    `SELECT u.id AS user_id, u.email, u.role, u.created_at::text,
            COALESCE(cp.full_name, au.full_name, u.email) AS full_name,
            COALESCE(cp.phone, '') AS phone,
            COALESCE(cp.alternate_phone, '') AS alternate_phone,
            cp.date_of_birth::text,
            COALESCE(cp.address, '') AS address,
            COALESCE(cp.city, '') AS city,
            COALESCE(cp.district, '') AS district,
            COALESCE(cp.state, '') AS state,
            COALESCE(cp.pincode, '') AS pincode,
            COALESCE(cp.preferred_contact_mode, 'phone') AS preferred_contact_mode
     FROM users u
     LEFT JOIN customer_profiles cp ON cp.user_id = u.id
     LEFT JOIN admin_users au ON au.user_id = u.id
     WHERE u.id = $1`,
    [session.userId]
  );

  const enquiriesRes = await query<EnquiryRecord>(
    `SELECT e.id, e.provider_name, e.service_name, e.subject, e.message, e.status,
            e.created_at::text, e.calculator_snapshot,
            COALESCE(
              (SELECT json_agg(json_build_object(
                'old_status', h.old_status,
                'new_status', h.new_status,
                'remarks', h.remarks,
                'created_at', h.created_at
              ) ORDER BY h.created_at ASC)
              FROM enquiry_status_history h WHERE h.enquiry_id = e.id),
              '[]'::json
            ) AS status_history
     FROM insurance_enquiries e
     WHERE e.user_id = $1
     ORDER BY e.created_at DESC`,
    [session.userId]
  );

  const submissionsRes = await query<HospitalSubmissionRecord>(
    `SELECT hs.*, hs.created_at::text, hs.reviewed_at::text, h.provider_code AS published_provider_code
     FROM hospital_submissions hs
     LEFT JOIN hospitals h ON h.id = hs.published_hospital_id
     WHERE hs.submitted_by_user_id = $1
     ORDER BY hs.created_at DESC`,
    [session.userId]
  );

  const quotationsRes = await query<SavedQuotationRecord>(
    `SELECT sq.id, sq.quote_number, sq.input_payload, sq.result_payload, sq.created_at::text,
            lp.plan_number, lp.name AS plan_name
     FROM saved_quotations sq
     JOIN lic_plans lp ON lp.id = sq.plan_id
     WHERE sq.user_id = $1
     ORDER BY sq.created_at DESC
     LIMIT 20`,
    [session.userId]
  );

  const statesRes = await query<{ name: string; hospital_count: number }>(
    "SELECT name, hospital_count FROM states WHERE hospital_count > 0 ORDER BY LOWER(name) ASC"
  );

  const profile = profileRes.rows[0];

  return (
    <div className="animate-fade-up">
      <section className="bg-navy-architecture text-white py-10 border-b border-[#C69738]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <UserCheck className="w-4 h-4" />
              Private Customer Account
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Welcome, {profile?.full_name || session.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Update your profile, follow insurance enquiry updates, or submit new
              hospitals via <strong>ADD NEW HOSPITAL</strong>.
            </p>
          </div>
          <div className="text-xs px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 font-mono-code">
            {session.email} ({session.role.toUpperCase()})
          </div>
        </div>
      </section>

      <CustomerProfileClient
        initialProfile={profile}
        initialEnquiries={enquiriesRes.rows}
        initialSubmissions={submissionsRes.rows}
        initialQuotations={quotationsRes.rows}
        initialStates={statesRes.rows}
      />
    </div>
  );
}
