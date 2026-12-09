"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  User,
  MessageSquare,
  PlusCircle,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  FileText,
  Save,
  Building2,
  Calculator,
} from "lucide-react";
import { SearchableSelect, SelectOption } from "./SearchableSelect";

export interface CustomerProfileData {
  user_id: number;
  email: string;
  role: string;
  created_at: string;
  full_name: string;
  phone: string;
  alternate_phone: string;
  date_of_birth: string | null;
  address: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  preferred_contact_mode: "phone" | "email" | "whatsapp";
}

export interface EnquiryRecord {
  id: number;
  provider_name: string;
  service_name: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  calculator_snapshot: Record<string, unknown> | null;
  status_history: {
    old_status: string | null;
    new_status: string;
    remarks: string;
    created_at: string;
  }[];
}

export interface HospitalSubmissionRecord {
  id: number;
  hospital_name: string;
  state: string;
  district: string;
  city: string;
  address: string;
  pincode: string;
  notes: string;
  status: "pending" | "approved" | "rejected";
  duplicate_warning: string;
  review_notes: string;
  published_hospital_id: number | null;
  published_provider_code: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export interface SavedQuotationRecord {
  id: number;
  quote_number: string;
  plan_number: string;
  plan_name: string;
  input_payload: { age: number; sumAssured: number; policyTerm: number; ppt: number };
  result_payload: {
    selectedMode?: { label: string; totalFirstYearInstallment: number };
    benefits?: { finalEstimatedMaturityAmount: number };
  };
  created_at: string;
}

const STATUS_BADGE: Record<string, string> = {
  new: "bg-blue-50 text-blue-800 border-blue-200",
  in_review: "bg-amber-50 text-amber-800 border-amber-200",
  contacted: "bg-indigo-50 text-indigo-800 border-indigo-200",
  quoted: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed: "bg-slate-100 text-slate-700 border-slate-200",
};

export function CustomerProfileClient({
  initialProfile,
  initialEnquiries,
  initialSubmissions,
  initialQuotations,
  initialStates,
}: {
  initialProfile: CustomerProfileData;
  initialEnquiries: EnquiryRecord[];
  initialSubmissions: HospitalSubmissionRecord[];
  initialQuotations: SavedQuotationRecord[];
  initialStates: { name: string; hospital_count: number }[];
}) {
  const [activeTab, setActiveTab] = useState<
    "profile" | "enquiries" | "add-hospital" | "quotations"
  >("profile");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#add-hospital") {
      setActiveTab("add-hospital");
    }
  }, []);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    fullName: initialProfile.full_name || "",
    phone: initialProfile.phone || "",
    alternatePhone: initialProfile.alternate_phone || "",
    dateOfBirth: initialProfile.date_of_birth
      ? String(initialProfile.date_of_birth).slice(0, 10)
      : "",
    address: initialProfile.address || "",
    city: initialProfile.city || "",
    district: initialProfile.district || "",
    state: initialProfile.state || "",
    pincode: initialProfile.pincode || "",
    preferredContactMode: initialProfile.preferred_contact_mode || "phone",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  // Enquiries & Quotations
  const [enquiries] = useState<EnquiryRecord[]>(initialEnquiries);
  const [quotations] = useState<SavedQuotationRecord[]>(initialQuotations);

  // ADD NEW HOSPITAL state
  const [submissions, setSubmissions] =
    useState<HospitalSubmissionRecord[]>(initialSubmissions);
  const [stateOptions] = useState<SelectOption[]>(
    initialStates.map((s) => ({
      value: s.name,
      label: s.name,
      count: s.hospital_count,
    }))
  );
  const [districtOptions, setDistrictOptions] = useState<SelectOption[]>([]);
  const [cityOptions, setCityOptions] = useState<SelectOption[]>([]);

  const [hospForm, setHospForm] = useState({
    hospitalName: "",
    state: "",
    district: "",
    city: "",
    address: "",
    pincode: "",
    notes: "",
  });
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [submittingHospital, setSubmittingHospital] = useState(false);
  const [hospSuccess, setHospSuccess] = useState<HospitalSubmissionRecord | null>(
    null
  );
  const [hospError, setHospError] = useState("");

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMessage("");
    setProfileError("");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileError(json.error || "Unable to save profile.");
        return;
      }
      setProfileMessage("Profile and contact details updated securely.");
    } catch {
      setProfileError("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleHospStateChange(nextState: string) {
    setHospForm((f) => ({ ...f, state: nextState, district: "", city: "" }));
    setDistrictOptions([]);
    setCityOptions([]);
    if (!nextState) return;
    setLoadingDistricts(true);
    try {
      const res = await fetch(
        `/api/hospitals/filters?state=${encodeURIComponent(nextState)}`
      );
      const json = await res.json();
      if (res.ok) {
        setDistrictOptions(
          (json.districts || []).map(
            (d: { name: string; hospital_count: number }) => ({
              value: d.name,
              label: d.name,
              count: d.hospital_count,
            })
          )
        );
      }
    } finally {
      setLoadingDistricts(false);
    }
  }

  async function handleHospDistrictChange(nextDistrict: string) {
    setHospForm((f) => ({ ...f, district: nextDistrict, city: "" }));
    setCityOptions([]);
    if (!nextDistrict || !hospForm.state) return;
    setLoadingCities(true);
    try {
      const res = await fetch(
        `/api/hospitals/filters?state=${encodeURIComponent(hospForm.state)}&district=${encodeURIComponent(nextDistrict)}`
      );
      const json = await res.json();
      if (res.ok) {
        setCityOptions(
          (json.cities || []).map(
            (c: { name: string; hospital_count: number }) => ({
              value: c.name,
              label: c.name,
              count: c.hospital_count,
            })
          )
        );
      }
    } finally {
      setLoadingCities(false);
    }
  }

  async function handleHospitalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setHospError("");
    setHospSuccess(null);
    setSubmittingHospital(true);
    try {
      const res = await fetch("/api/hospital-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hospForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setHospError(json.error || "Unable to submit new hospital.");
        return;
      }
      setHospSuccess(json.submission);
      setSubmissions((prev) => [json.submission, ...prev]);
      setHospForm({
        hospitalName: "",
        state: "",
        district: "",
        city: "",
        address: "",
        pincode: "",
        notes: "",
      });
      setDistrictOptions([]);
      setCityOptions([]);
    } catch {
      setHospError("Network error while submitting hospital.");
    } finally {
      setSubmittingHospital(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "profile", label: "My Profile & Contact", icon: User },
          {
            id: "enquiries",
            label: `Submitted Enquiries (${enquiries.length})`,
            icon: MessageSquare,
          },
          {
            id: "add-hospital",
            label: `ADD NEW HOSPITAL (${submissions.length})`,
            icon: PlusCircle,
          },
          {
            id: "quotations",
            label: `Saved LIC Quotes (${quotations.length})`,
            icon: Calculator,
          },
        ].map((t) => {
          const IconComp = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                active
                  ? "bg-[#0B1B36] text-[#D4AF37] shadow-sm"
                  : "bg-white border border-slate-200 text-slate-700 hover:border-[#0B1B36]"
              }`}
            >
              <IconComp className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFILE */}
      {activeTab === "profile" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-3xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-[#0B1B36]">
                Customer Account Details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Signed in as <strong>{initialProfile.email}</strong> (private to
                your account)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("add-hospital")}
              className="px-3.5 py-2 rounded-xl bg-[#FDF8EC] border border-[#C69738] text-xs font-bold text-[#0B1B36]"
            >
              + ADD NEW HOSPITAL
            </button>
          </div>

          {profileMessage && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {profileMessage}
            </div>
          )}
          {profileError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {profileError}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.fullName}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, fullName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Primary Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Alternate Phone
                </label>
                <input
                  type="tel"
                  value={profileForm.alternatePhone}
                  onChange={(e) =>
                    setProfileForm((f) => ({
                      ...f,
                      alternatePhone: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={profileForm.dateOfBirth}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, dateOfBirth: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Residential / Correspondence Address
                </label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, address: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, state: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  District
                </label>
                <input
                  type="text"
                  value={profileForm.district}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, district: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  City / Place
                </label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, city: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Pincode
                </label>
                <input
                  type="text"
                  value={profileForm.pincode}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, pincode: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Preferred Contact Mode
                </label>
                <select
                  value={profileForm.preferredContactMode}
                  onChange={(e) =>
                    setProfileForm((f) => ({
                      ...f,
                      preferredContactMode: e.target.value as
                        | "phone"
                        | "email"
                        | "whatsapp",
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
                >
                  <option value="phone">Phone Call</option>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B1B36] text-white font-semibold text-sm hover:bg-[#13294B] disabled:opacity-60"
            >
              <Save className="w-4 h-4 text-[#D4AF37]" />
              {savingProfile ? "Saving Profile..." : "Save Profile Changes"}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: SUBMITTED ENQUIRIES */}
      {activeTab === "enquiries" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0B1B36]">
                My Insurance Enquiries
              </h2>
              <p className="text-xs text-slate-500">
                Track all requests submitted while signed in, including status
                history updates from the Galaxy team.
              </p>
            </div>
            <Link
              href="/services"
              className="px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold self-start"
            >
              Submit New Service Enquiry
            </Link>
          </div>

          {enquiries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              You have not submitted any enquiries from this account yet.
            </div>
          ) : (
            <div className="space-y-4">
              {enquiries.map((eq) => (
                <div
                  key={eq.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A7223]">
                        Ref #{eq.id} &bull; {eq.provider_name}
                      </span>
                      <h3 className="text-base font-bold text-[#0B1B36]">
                        {eq.subject || eq.service_name}
                      </h3>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${
                        STATUS_BADGE[eq.status] || STATUS_BADGE.new
                      }`}
                    >
                      {eq.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700">{eq.message}</p>

                  {eq.status_history && eq.status_history.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Status History
                      </div>
                      {eq.status_history.map((h, idx) => (
                        <div
                          key={idx}
                          className="text-xs text-slate-600 flex flex-wrap items-center gap-2"
                        >
                          <span className="font-mono-code text-[11px] text-slate-400">
                            {new Date(h.created_at).toLocaleString("en-IN")}
                          </span>
                          <span className="font-semibold text-[#0B1B36] uppercase">
                            {h.new_status.replace("_", " ")}
                          </span>
                          <span>&mdash; {h.remarks}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADD NEW HOSPITAL + SUBMISSION TRACKER */}
      {activeTab === "add-hospital" && (
        <div id="add-hospital" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-[#0B1B36] px-6 py-4 text-white border-b border-[#C69738]/40">
              <div className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                Directory Contribution
              </div>
              <h2 className="text-xl font-bold mt-0.5">ADD NEW HOSPITAL</h2>
              <p className="text-xs text-slate-300 mt-1">
                Submit a hospital not yet listed in our directory. Submissions are
                reviewed and verified by an Administrator prior to publishing.
              </p>
            </div>

            <form onSubmit={handleHospitalSubmit} className="p-6 space-y-4">
              {hospSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    Submission #{hospSuccess.id} Received (Pending Admin Review)
                  </div>
                  <p className="text-xs">
                    &ldquo;{hospSuccess.hospital_name}&rdquo; ({hospSuccess.city},{" "}
                    {hospSuccess.district}, {hospSuccess.state}) has been saved to
                    the pending verification queue and has NOT been published
                    publicly yet.
                  </p>
                  {hospSuccess.duplicate_warning && (
                    <p className="text-xs text-amber-800 bg-amber-50 p-2 rounded-lg border border-amber-200 mt-1">
                      Note: {hospSuccess.duplicate_warning}
                    </p>
                  )}
                </div>
              )}

              {hospError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  {hospError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] mb-1.5">
                  1. Hospital Name *
                </label>
                <input
                  type="text"
                  required
                  value={hospForm.hospitalName}
                  onChange={(e) =>
                    setHospForm((f) => ({ ...f, hospitalName: e.target.value }))
                  }
                  placeholder="Full registered name of the hospital"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <SearchableSelect
                id="sub-state"
                stepBadge="FIELD 2"
                label="State *"
                placeholder="Select or type State..."
                options={stateOptions}
                value={hospForm.state}
                onChange={handleHospStateChange}
                allowCustom
              />

              <SearchableSelect
                id="sub-district"
                stepBadge="FIELD 3"
                label="District *"
                placeholder={
                  hospForm.state
                    ? "Select or type District..."
                    : "Select State first..."
                }
                options={districtOptions}
                value={hospForm.district}
                onChange={handleHospDistrictChange}
                disabled={!hospForm.state}
                loading={loadingDistricts}
                allowCustom
              />

              <SearchableSelect
                id="sub-city"
                stepBadge="FIELD 4"
                label="Place / City *"
                placeholder={
                  hospForm.district
                    ? "Select or enter Place / City..."
                    : "Select District first..."
                }
                options={cityOptions}
                value={hospForm.city}
                onChange={(val) => setHospForm((f) => ({ ...f, city: val }))}
                disabled={!hospForm.district}
                loading={loadingCities}
                allowCustom
              />

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  5. Full Address (Optional Initially)
                </label>
                <textarea
                  rows={2}
                  value={hospForm.address}
                  onChange={(e) =>
                    setHospForm((f) => ({ ...f, address: e.target.value }))
                  }
                  placeholder="Street, landmark, road..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    6. Pincode (Optional Initially)
                  </label>
                  <input
                    type="text"
                    value={hospForm.pincode}
                    onChange={(e) =>
                      setHospForm((f) => ({ ...f, pincode: e.target.value }))
                    }
                    placeholder="e.g., 612001"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Additional Notes
                  </label>
                  <input
                    type="text"
                    value={hospForm.notes}
                    onChange={(e) =>
                      setHospForm((f) => ({ ...f, notes: e.target.value }))
                    }
                    placeholder="Branch / landmark detail"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  submittingHospital ||
                  !hospForm.hospitalName ||
                  !hospForm.state ||
                  !hospForm.district ||
                  !hospForm.city
                }
                className="w-full py-3 px-4 rounded-xl bg-[#0B1B36] hover:bg-[#13294B] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <PlusCircle className="w-4 h-4 text-[#D4AF37]" />
                {submittingHospital
                  ? "Submitting for Review..."
                  : "Submit New Hospital for Admin Approval"}
              </button>
            </form>
          </div>

          {/* Right Column: Customer Submission History & Status */}
          <div className="lg:col-span-6 space-y-4">
            <h3 className="text-lg font-bold text-[#0B1B36] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#C69738]" />
              Your Submitted Hospitals ({submissions.length})
            </h3>

            {submissions.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No hospital submissions recorded yet. Use the form on the left to
                suggest a new hospital entry.
              </div>
            ) : (
              <div className="space-y-3.5">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono-code text-slate-500">
                          Submission #{sub.id} &bull;{" "}
                          {new Date(sub.created_at).toLocaleDateString("en-IN")}
                        </span>
                        <h4 className="font-bold text-base text-[#0B1B36]">
                          {sub.hospital_name}
                        </h4>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                          sub.status === "approved"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : sub.status === "rejected"
                              ? "bg-red-50 text-red-800 border border-red-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {sub.status === "approved" && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {sub.status === "rejected" && (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {sub.status === "pending" && <Clock className="w-3.5 h-3.5" />}
                        {sub.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      {sub.city}, {sub.district}, {sub.state}
                      {sub.pincode ? ` - ${sub.pincode}` : ""}
                    </p>
                    {sub.address && (
                      <p className="text-xs text-slate-500">{sub.address}</p>
                    )}

                    {sub.published_provider_code && (
                      <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg inline-block">
                        Published in Directory (Provider Code:{" "}
                        <span className="font-mono-code">
                          {sub.published_provider_code}
                        </span>
                        )
                      </div>
                    )}

                    {sub.review_notes && (
                      <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <strong>Admin Note:</strong> {sub.review_notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SAVED LIC QUOTATIONS */}
      {activeTab === "quotations" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#0B1B36]">
              Saved LIC Premium Estimate Quotations
            </h2>
            <Link
              href="/lic-calculator"
              className="px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold"
            >
              Calculate New Quote
            </Link>
          </div>
          {quotations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Download any PDF quotation inside the LIC Calculator while logged in
              to save it here for quick reference.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quotations.map((q) => (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-xs font-bold text-[#9A7223]">
                      {q.quote_number}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(q.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-[#0B1B36]">
                    Plan {q.plan_number} &mdash; {q.plan_name}
                  </h3>
                  <div className="text-xs text-slate-600 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-[#C69738]" />
                    Age {q.input_payload.age} | Sum Assured ₹
                    {Number(q.input_payload.sumAssured).toLocaleString("en-IN")} | Term{" "}
                    {q.input_payload.policyTerm}y
                  </div>
                  {q.result_payload?.selectedMode && (
                    <div className="text-xs font-semibold text-[#0B1B36] pt-1">
                      Installment: ₹
                      {Number(
                        q.result_payload.selectedMode.totalFirstYearInstallment
                      ).toLocaleString("en-IN")}{" "}
                      ({q.result_payload.selectedMode.label})
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
