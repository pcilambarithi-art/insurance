"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Building2,
  ClipboardCheck,
  MessageSquare,
  Briefcase,
  Calculator,
  Users,
  ShieldAlert,
  Download,
  Upload,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Search,
  Save,
  AlertTriangle,
  Database,
} from "lucide-react";

interface OverviewKpis {
  total_hospitals: number;
  total_states: number;
  total_districts: number;
  total_cities: number;
  pending_submissions: number;
  approved_submissions: number;
  rejected_submissions: number;
  total_customers: number;
  new_customers_30d: number;
  total_enquiries: number;
  new_enquiries: number;
  active_providers: number;
  active_services: number;
  active_lic_plans: number;
}

interface AdminHospital {
  id: number;
  s_no: number | null;
  provider_code: string;
  hospital_name: string;
  address: string;
  city: string;
  pincode: string;
  district: string;
  state: string;
  source: string;
  is_active: boolean;
}

interface AdminSubmission {
  id: number;
  submitted_by_user_id: number;
  submitter_email: string;
  submitter_name: string | null;
  submitter_phone: string | null;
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
  published_provider_code: string | null;
  created_at: string;
  potential_duplicates: {
    id: number;
    provider_code: string;
    hospital_name: string;
    city: string;
    district: string;
    state: string;
  }[];
}

interface AdminEnquiry {
  id: number;
  provider_name: string;
  service_name: string;
  customer_name: string;
  phone: string;
  email: string;
  city: string;
  subject: string;
  message: string;
  calculator_snapshot: Record<string, unknown> | null;
  status: "new" | "in_review" | "contacted" | "quoted" | "closed";
  assigned_admin_notes: string;
  created_at: string;
}

interface AdminProvider {
  id: number;
  slug: string;
  name: string;
  short_name: string;
  category: string;
  tagline: string;
  description: string;
  website_url: string;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

interface AdminService {
  id: number;
  provider_id: number;
  provider_short_name: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  assistance_points: string[];
  disclaimer: string;
  is_active: boolean;
  sort_order: number;
}

interface AdminLicPlan {
  id: number;
  plan_number: string;
  legacy_plan_number: string;
  uin: string;
  name: string;
  tagline: string;
  description: string;
  bonus_rate_per_1000: number;
  fab_rate_per_1000: number;
  guaranteed_addition_per_1000: number;
  gst_first_year_pct: number;
  gst_renewal_pct: number;
  gst_note: string;
  is_active: boolean;
  rate_count: number;
}

interface AdminLicRate {
  id: number;
  plan_id: number;
  age: number;
  policy_term: number;
  ppt: number;
  rate_per_1000: number;
  source_note: string;
}

interface AdminCustomer {
  id: number;
  email: string;
  full_name: string | null;
  phone: string | null;
  city: string | null;
  district: string | null;
  state: string | null;
  enquiry_count: number;
  submission_count: number;
  created_at: string;
}

interface AuditLogItem {
  id: number;
  actor_role: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export function AdminDashboardClient() {
  const [activeTab, setActiveTab] = useState<
    | "submissions"
    | "hospitals"
    | "enquiries"
    | "services"
    | "lic"
    | "customers"
    | "audit"
  >("submissions");

  const [kpis, setKpis] = useState<OverviewKpis | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Submissions
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([]);
  const [subFilter, setSubFilter] = useState<string>("all");
  const [reviewEdits, setReviewEdits] = useState<
    Record<
      number,
      {
        hospitalName: string;
        state: string;
        district: string;
        city: string;
        address: string;
        pincode: string;
        providerCode: string;
        reviewNotes: string;
      }
    >
  >({});

  // Hospitals
  const [hospitals, setHospitals] = useState<AdminHospital[]>([]);
  const [hospTotal, setHospTotal] = useState(0);
  const [hospPage, setHospPage] = useState(1);
  const [hospSearch, setHospSearch] = useState("");
  const [hospState, setHospState] = useState("");
  const [hospDistrict, setHospDistrict] = useState("");
  const [hospCity, setHospCity] = useState("");
  const [newHosp, setNewHosp] = useState({
    providerCode: "",
    hospitalName: "",
    state: "",
    district: "",
    city: "",
    address: "",
    pincode: "",
  });
  const [editingHospital, setEditingHospital] = useState<AdminHospital | null>(null);
  const [uploadingExcel, setUploadingExcel] = useState(false);

  // Enquiries
  const [enquiries, setEnquiries] = useState<AdminEnquiry[]>([]);
  const [enqFilter, setEnqFilter] = useState("all");
  const [enqDrafts, setEnqDrafts] = useState<
    Record<number, { status: AdminEnquiry["status"]; remarks: string; assignedAdminNotes: string }>
  >({});

  // Providers & Services
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [newProvider, setNewProvider] = useState({
    name: "",
    shortName: "",
    category: "General Insurance",
    tagline: "",
    description: "",
  });
  const [newService, setNewService] = useState({
    providerId: "",
    title: "",
    category: "Policy Assistance",
    summary: "",
    description: "",
    disclaimer: "Insurance terms and eligibility are governed solely by the insurer.",
  });
  const [editingService, setEditingService] = useState<AdminService | null>(null);

  // LIC Plans & Rates
  const [licPlans, setLicPlans] = useState<AdminLicPlan[]>([]);
  const [editingPlan, setEditingPlan] = useState<AdminLicPlan | null>(null);
  const [selectedPlanIdForRates, setSelectedPlanIdForRates] = useState<number | null>(
    null
  );
  const [licRates, setLicRates] = useState<AdminLicRate[]>([]);
  const [newRateForm, setNewRateForm] = useState({
    age: 30,
    policyTerm: 20,
    ppt: 20,
    ratePer1000: 55.0,
    sourceNote: "Verified LIC brochure update",
  });

  // Customers
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [custSearch, setCustSearch] = useState("");

  function notify(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const json = await res.json();
      setKpis(json.kpis);
      setAuditLogs(json.recentAuditLogs || []);
    }
  }, []);

  const loadSubmissions = useCallback(async () => {
    const qs = subFilter !== "all" ? `?status=${subFilter}` : "";
    const res = await fetch(`/api/admin/submissions${qs}`);
    if (res.ok) {
      const json = await res.json();
      const items: AdminSubmission[] = json.items || [];
      setSubmissions(items);
      const drafts: typeof reviewEdits = {};
      items.forEach((s) => {
        drafts[s.id] = {
          hospitalName: s.hospital_name,
          state: s.state,
          district: s.district,
          city: s.city,
          address: s.address || "",
          pincode: s.pincode || "",
          providerCode: s.published_provider_code || "",
          reviewNotes: s.review_notes || "",
        };
      });
      setReviewEdits(drafts);
    }
  }, [subFilter]);

  const loadHospitals = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("page", String(hospPage));
    params.set("pageSize", "20");
    if (hospSearch.trim()) params.set("q", hospSearch.trim());
    if (hospState.trim()) params.set("state", hospState.trim());
    if (hospDistrict.trim()) params.set("district", hospDistrict.trim());
    if (hospCity.trim()) params.set("city", hospCity.trim());

    const res = await fetch(`/api/admin/hospitals?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setHospitals(json.items || []);
      setHospTotal(json.totalCount ?? 0);
    }
  }, [hospPage, hospSearch, hospState, hospDistrict, hospCity]);

  const loadEnquiries = useCallback(async () => {
    const qs = enqFilter !== "all" ? `?status=${enqFilter}` : "";
    const res = await fetch(`/api/admin/enquiries${qs}`);
    if (res.ok) {
      const json = await res.json();
      const items: AdminEnquiry[] = json.items || [];
      setEnquiries(items);
      const drafts: typeof enqDrafts = {};
      items.forEach((e) => {
        drafts[e.id] = {
          status: e.status,
          remarks: "",
          assignedAdminNotes: e.assigned_admin_notes || "",
        };
      });
      setEnqDrafts(drafts);
    }
  }, [enqFilter]);

  const loadProvidersServices = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([
      fetch("/api/admin/providers"),
      fetch("/api/admin/services"),
    ]);
    if (pRes.ok) {
      const pJson = await pRes.json();
      setProviders(pJson.items || []);
      if (pJson.items?.length && !newService.providerId) {
        setNewService((prev) => ({
          ...prev,
          providerId: String(pJson.items[0].id),
        }));
      }
    }
    if (sRes.ok) {
      const sJson = await sRes.json();
      setServices(sJson.items || []);
    }
  }, [newService.providerId]);

  const loadLicPlans = useCallback(async () => {
    const res = await fetch("/api/admin/lic-plans");
    if (res.ok) {
      const json = await res.json();
      const items: AdminLicPlan[] = (json.items || []).map(
        (p: AdminLicPlan) => ({
          ...p,
          bonus_rate_per_1000: Number(p.bonus_rate_per_1000),
          fab_rate_per_1000: Number(p.fab_rate_per_1000),
          guaranteed_addition_per_1000: Number(p.guaranteed_addition_per_1000),
          gst_first_year_pct: Number(p.gst_first_year_pct),
          gst_renewal_pct: Number(p.gst_renewal_pct),
        })
      );
      setLicPlans(items);
      if (items.length && selectedPlanIdForRates === null) {
        setSelectedPlanIdForRates(items[0].id);
      }
    }
  }, [selectedPlanIdForRates]);

  const loadLicRates = useCallback(async (planId: number) => {
    const res = await fetch(`/api/admin/lic-rates?planId=${planId}`);
    if (res.ok) {
      const json = await res.json();
      setLicRates(json.items || []);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    const qs = custSearch.trim()
      ? `?q=${encodeURIComponent(custSearch.trim())}`
      : "";
    const res = await fetch(`/api/admin/customers${qs}`);
    if (res.ok) {
      const json = await res.json();
      setCustomers(json.items || []);
    }
  }, [custSearch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (activeTab === "submissions") loadSubmissions();
    if (activeTab === "hospitals") loadHospitals();
    if (activeTab === "enquiries") loadEnquiries();
    if (activeTab === "services") loadProvidersServices();
    if (activeTab === "lic") loadLicPlans();
    if (activeTab === "customers") loadCustomers();
    if (activeTab === "audit") loadOverview();
  }, [
    activeTab,
    loadSubmissions,
    loadHospitals,
    loadEnquiries,
    loadProvidersServices,
    loadLicPlans,
    loadCustomers,
    loadOverview,
  ]);

  useEffect(() => {
    if (activeTab === "lic" && selectedPlanIdForRates !== null) {
      loadLicRates(selectedPlanIdForRates);
    }
  }, [activeTab, selectedPlanIdForRates, loadLicRates]);

  async function handleReviewSubmission(id: number, action: "approve" | "reject") {
    const draft = reviewEdits[id];
    if (!draft) return;
    const res = await fetch(`/api/admin/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, action }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error || "Failed to review submission.");
      return;
    }
    notify(
      "ok",
      action === "approve"
        ? `Approved submission #${id} and published ${json.hospital?.provider_code} to directory.`
        : `Rejected submission #${id}.`
    );
    await Promise.all([loadSubmissions(), loadOverview()]);
  }

  async function handleCreateHospital(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/hospitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newHosp),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error || "Failed to add hospital.");
      return;
    }
    notify("ok", `Added hospital ${json.hospital.provider_code}.`);
    setNewHosp({
      providerCode: "",
      hospitalName: "",
      state: "",
      district: "",
      city: "",
      address: "",
      pincode: "",
    });
    await Promise.all([loadHospitals(), loadOverview()]);
  }

  async function handleUpdateHospital(e: React.FormEvent) {
    e.preventDefault();
    if (!editingHospital) return;
    const res = await fetch(`/api/admin/hospitals/${editingHospital.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providerCode: editingHospital.provider_code,
        hospitalName: editingHospital.hospital_name,
        address: editingHospital.address,
        city: editingHospital.city,
        pincode: editingHospital.pincode,
        district: editingHospital.district,
        state: editingHospital.state,
        isActive: editingHospital.is_active,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error || "Failed to update hospital.");
      return;
    }
    notify("ok", `Updated hospital ${editingHospital.provider_code}.`);
    setEditingHospital(null);
    await Promise.all([loadHospitals(), loadOverview()]);
  }

  async function handleDeleteHospital(id: number, name: string) {
    if (!confirm(`Permanently delete "${name}" from the hospital directory?`)) {
      return;
    }
    const res = await fetch(`/api/admin/hospitals/${id}`, { method: "DELETE" });
    if (!res.ok) {
      notify("err", "Failed to delete hospital.");
      return;
    }
    notify("ok", `Deleted hospital "${name}".`);
    await Promise.all([loadHospitals(), loadOverview()]);
  }

  async function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingExcel(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/hospitals/import", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        notify("err", json.error || "Excel import failed.");
        return;
      }
      notify(
        "ok",
        `Imported ${json.upserted} rows from ${json.filename} (skipped ${json.skipped}).`
      );
      await Promise.all([loadHospitals(), loadOverview()]);
    } finally {
      setUploadingExcel(false);
      e.target.value = "";
    }
  }

  async function handleSaveEnquiry(id: number) {
    const d = enqDrafts[id];
    if (!d) return;
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...d }),
    });
    if (!res.ok) {
      notify("err", "Failed to update enquiry status.");
      return;
    }
    notify("ok", `Updated enquiry #${id} status to ${d.status}.`);
    await Promise.all([loadEnquiries(), loadOverview()]);
  }

  async function handleCreateProvider(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProvider),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error || "Failed to add provider.");
      return;
    }
    notify("ok", `Added provider "${json.provider.name}".`);
    setNewProvider({
      name: "",
      shortName: "",
      category: "General Insurance",
      tagline: "",
      description: "",
    });
    await Promise.all([loadProvidersServices(), loadOverview()]);
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newService,
        providerId: Number(newService.providerId),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify("err", json.error || "Failed to create service.");
      return;
    }
    notify("ok", `Added service "${json.service.title}".`);
    setNewService((s) => ({ ...s, title: "", summary: "", description: "" }));
    await Promise.all([loadProvidersServices(), loadOverview()]);
  }

  async function handleUpdateService(e: React.FormEvent) {
    e.preventDefault();
    if (!editingService) return;
    const res = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingService.id,
        providerId: editingService.provider_id,
        title: editingService.title,
        category: editingService.category,
        summary: editingService.summary,
        description: editingService.description,
        assistancePoints: editingService.assistance_points || [],
        disclaimer: editingService.disclaimer,
        isActive: editingService.is_active,
        sortOrder: editingService.sort_order,
      }),
    });
    if (!res.ok) {
      notify("err", "Failed to save service changes.");
      return;
    }
    notify("ok", `Updated service "${editingService.title}".`);
    setEditingService(null);
    await loadProvidersServices();
  }

  async function handleSaveLicPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlan) return;
    const res = await fetch("/api/admin/lic-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingPlan.id,
        name: editingPlan.name,
        tagline: editingPlan.tagline,
        description: editingPlan.description,
        bonusRatePer1000: Number(editingPlan.bonus_rate_per_1000),
        fabRatePer1000: Number(editingPlan.fab_rate_per_1000),
        guaranteedAdditionPer1000: Number(editingPlan.guaranteed_addition_per_1000),
        gstFirstYearPct: Number(editingPlan.gst_first_year_pct),
        gstRenewalPct: Number(editingPlan.gst_renewal_pct),
        gstNote: editingPlan.gst_note,
        isActive: editingPlan.is_active,
      }),
    });
    if (!res.ok) {
      notify("err", "Failed to update LIC plan.");
      return;
    }
    notify("ok", `Updated LIC Plan ${editingPlan.plan_number}.`);
    setEditingPlan(null);
    await loadLicPlans();
  }

  async function handleUpsertRate(e: React.FormEvent) {
    e.preventDefault();
    if (selectedPlanIdForRates === null) return;
    const res = await fetch("/api/admin/lic-rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planId: selectedPlanIdForRates,
        age: Number(newRateForm.age),
        policyTerm: Number(newRateForm.policyTerm),
        ppt: Number(newRateForm.ppt),
        ratePer1000: Number(newRateForm.ratePer1000),
        sourceNote: newRateForm.sourceNote,
      }),
    });
    if (!res.ok) {
      notify("err", "Failed to save tabular rate.");
      return;
    }
    notify("ok", "Saved verified LIC tabular rate row.");
    await Promise.all([loadLicRates(selectedPlanIdForRates), loadLicPlans()]);
  }

  async function handleDeleteRate(rateId: number) {
    if (selectedPlanIdForRates === null) return;
    const res = await fetch(`/api/admin/lic-rates?id=${rateId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("ok", "Removed tabular rate row.");
      await Promise.all([loadLicRates(selectedPlanIdForRates), loadLicPlans()]);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-xl border text-sm font-semibold flex items-center gap-2 ${
            toast.type === "ok"
              ? "bg-[#0B1B36] text-[#D4AF37] border-[#C69738]"
              : "bg-red-700 text-white border-red-900"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          {toast.text}
        </div>
      )}

      {/* KPI Overview Cards */}
      {kpis && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#0B1B36] flex items-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-[#C69738]" />
              Operations Overview
            </h2>
            <a
              href="/api/admin/backup"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold hover:bg-[#13294B]"
            >
              <Database className="w-3.5 h-3.5 text-[#D4AF37]" />
              Download Database Backup (.json)
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              {
                label: "Total Hospitals",
                val: kpis.total_hospitals.toLocaleString("en-IN"),
                sub: `${kpis.total_states} States`,
              },
              {
                label: "Districts / Cities",
                val: `${kpis.total_districts} / ${kpis.total_cities}`,
                sub: "Active geo nodes",
              },
              {
                label: "Pending Submissions",
                val: kpis.pending_submissions,
                sub: `${kpis.approved_submissions} Approved | ${kpis.rejected_submissions} Rejected`,
                highlight: kpis.pending_submissions > 0,
              },
              {
                label: "Customers",
                val: kpis.total_customers,
                sub: `${kpis.new_customers_30d} new (30d)`,
              },
              {
                label: "Enquiries",
                val: kpis.total_enquiries,
                sub: `${kpis.new_enquiries} unread/new`,
                highlight: kpis.new_enquiries > 0,
              },
              {
                label: "Providers / Plans",
                val: `${kpis.active_providers} / ${kpis.active_lic_plans}`,
                sub: `${kpis.active_services} active services`,
              },
            ].map((card) => (
              <div
                key={card.label}
                className={`rounded-2xl p-4 border shadow-xs ${
                  card.highlight
                    ? "bg-[#FDF8EC] border-[#C69738]"
                    : "bg-white border-slate-200"
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {card.label}
                </div>
                <div className="text-2xl font-bold text-[#0B1B36] mt-1">
                  {card.val}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{card.sub}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "submissions", label: "Hospital Submissions", icon: ClipboardCheck },
          { id: "hospitals", label: "Hospital Directory", icon: Building2 },
          { id: "enquiries", label: "Enquiries", icon: MessageSquare },
          { id: "services", label: "Providers & Services", icon: Briefcase },
          { id: "lic", label: "LIC Plans & Rates", icon: Calculator },
          { id: "customers", label: "Customers", icon: Users },
          { id: "audit", label: "Audit Trail", icon: ShieldAlert },
        ].map((tab) => {
          const IconComp = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                active
                  ? "bg-[#0B1B36] text-[#D4AF37]"
                  : "bg-white border border-slate-200 text-slate-700 hover:border-[#0B1B36]"
              }`}
            >
              <IconComp className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HOSPITAL SUBMISSIONS APPROVAL */}
      {activeTab === "submissions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-[#0B1B36]">
              Customer Hospital Submissions Review Queue
            </h3>
            <select
              value={subFilter}
              onChange={(e) => setSubFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Only</option>
              <option value="approved">Approved Only</option>
              <option value="rejected">Rejected Only</option>
            </select>
          </div>

          {submissions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No hospital submissions match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((sub) => {
                const draft = reviewEdits[sub.id];
                const isPending = sub.status === "pending";
                return (
                  <div
                    key={sub.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="font-mono-code text-xs font-bold text-[#9A7223]">
                          SUBMISSION #{sub.id} &bull; {sub.status.toUpperCase()}
                        </span>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Submitted by{" "}
                          <strong>{sub.submitter_name || sub.submitter_email}</strong>{" "}
                          ({sub.submitter_email}
                          {sub.submitter_phone ? `, ${sub.submitter_phone}` : ""}) on{" "}
                          {new Date(sub.created_at).toLocaleString("en-IN")}
                        </div>
                      </div>
                      {sub.published_provider_code && (
                        <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono-code text-xs font-bold">
                          Published: {sub.published_provider_code}
                        </span>
                      )}
                    </div>

                    {/* Potential Duplicate Matches */}
                    {sub.potential_duplicates &&
                      sub.potential_duplicates.length > 0 && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 space-y-1">
                          <div className="font-bold flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-700" />
                            Potential Duplicate Matches Detected in Same District
                          </div>
                          <ul className="list-disc pl-5 space-y-0.5">
                            {sub.potential_duplicates.map((dup) => (
                              <li key={dup.id}>
                                <span className="font-mono-code font-bold">
                                  {dup.provider_code}
                                </span>
                                : {dup.hospital_name} ({dup.city}, {dup.district})
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {isPending && draft ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              Hospital Name (Editable)
                            </label>
                            <input
                              type="text"
                              value={draft.hospitalName}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: {
                                    ...draft,
                                    hospitalName: e.target.value,
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              State
                            </label>
                            <input
                              type="text"
                              value={draft.state}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, state: e.target.value },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              District
                            </label>
                            <input
                              type="text"
                              value={draft.district}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: {
                                    ...draft,
                                    district: e.target.value,
                                  },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              City / Place
                            </label>
                            <input
                              type="text"
                              value={draft.city}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, city: e.target.value },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              Pincode
                            </label>
                            <input
                              type="text"
                              value={draft.pincode}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, pincode: e.target.value },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              Provider Code (Blank = Auto GAL-XXXXX)
                            </label>
                            <input
                              type="text"
                              value={draft.providerCode}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: {
                                    ...draft,
                                    providerCode: e.target.value,
                                  },
                                }))
                              }
                              placeholder={`GAL-${String(sub.id).padStart(5, "0")}`}
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-code"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="font-semibold text-slate-600 block mb-1">
                              Address
                            </label>
                            <input
                              type="text"
                              value={draft.address}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: { ...draft, address: e.target.value },
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                          <div>
                            <label className="font-semibold text-slate-600 block mb-1">
                              Admin Review Notes
                            </label>
                            <input
                              type="text"
                              value={draft.reviewNotes}
                              onChange={(e) =>
                                setReviewEdits((prev) => ({
                                  ...prev,
                                  [sub.id]: {
                                    ...draft,
                                    reviewNotes: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Verification outcome note..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-300"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2.5 pt-2">
                          <button
                            type="button"
                            onClick={() => handleReviewSubmission(sub.id, "approve")}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Approve &amp; Publish to Directory
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewSubmission(sub.id, "reject")}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject Submission
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-700 space-y-1">
                        <div className="font-bold text-sm text-[#0B1B36]">
                          {sub.hospital_name}
                        </div>
                        <div>
                          {sub.city}, {sub.district}, {sub.state}{" "}
                          {sub.pincode ? `- ${sub.pincode}` : ""}
                        </div>
                        {sub.review_notes && (
                          <div className="text-slate-500">
                            Review Note: {sub.review_notes}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HOSPITAL DIRECTORY MANAGEMENT */}
      {activeTab === "hospitals" && (
        <div className="space-y-6">
          {/* Import / Export & Add Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateHospital}
              className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
            >
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1B36] flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#C69738]" />
                Add Hospital Directly to Directory
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Provider Code (e.g. GAL-1001) *"
                  value={newHosp.providerCode}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, providerCode: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 font-mono-code"
                />
                <input
                  type="text"
                  required
                  placeholder="Hospital Name *"
                  value={newHosp.hospitalName}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, hospitalName: e.target.value }))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="State *"
                  value={newHosp.state}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, state: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="District *"
                  value={newHosp.district}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, district: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="City / Place *"
                  value={newHosp.city}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, city: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="Full Address"
                  value={newHosp.address}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, address: e.target.value }))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="Pincode"
                  value={newHosp.pincode}
                  onChange={(e) =>
                    setNewHosp((h) => ({ ...h, pincode: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-bold hover:bg-[#13294B]"
              >
                Save Hospital Record
              </button>
            </form>

            {/* Excel Import & Export Card */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B1B36]">
                Excel Import &amp; Export
              </h3>
              <label className="block border-2 border-dashed border-slate-300 hover:border-[#C69738] rounded-xl p-4 text-center cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-[#C69738] mx-auto mb-1" />
                <span className="text-xs font-bold text-[#0B1B36] block">
                  {uploadingExcel
                    ? "Importing Workbook..."
                    : "Upload .xlsx / .xls / .csv File"}
                </span>
                <span className="text-[11px] text-slate-500">
                  Upserts by Provider Code while preserving all branches
                </span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/admin/hospitals/export?format=xlsx&state=${encodeURIComponent(hospState)}&district=${encodeURIComponent(hospDistrict)}&city=${encodeURIComponent(hospCity)}&q=${encodeURIComponent(hospSearch)}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDF8EC] border border-[#C69738] text-xs font-bold text-[#0B1B36]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .xlsx
                </a>
                <a
                  href={`/api/admin/hospitals/export?format=csv&state=${encodeURIComponent(hospState)}&district=${encodeURIComponent(hospDistrict)}&city=${encodeURIComponent(hospCity)}&q=${encodeURIComponent(hospSearch)}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-[#0B1B36]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .csv
                </a>
              </div>
            </div>
          </div>

          {/* Hospital Filter & Edit List */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={hospSearch}
                  onChange={(e) => {
                    setHospSearch(e.target.value);
                    setHospPage(1);
                  }}
                  placeholder="Search hospital, code, pincode..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <input
                type="text"
                value={hospState}
                onChange={(e) => {
                  setHospState(e.target.value);
                  setHospPage(1);
                }}
                placeholder="Filter exact State..."
                className="px-3 py-2 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={hospDistrict}
                onChange={(e) => {
                  setHospDistrict(e.target.value);
                  setHospPage(1);
                }}
                placeholder="Filter exact District..."
                className="px-3 py-2 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={hospCity}
                onChange={(e) => {
                  setHospCity(e.target.value);
                  setHospPage(1);
                }}
                placeholder="Filter exact City..."
                className="px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>

            {editingHospital && (
              <form
                onSubmit={handleUpdateHospital}
                className="rounded-xl bg-[#FDF8EC] border border-[#C69738] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-[#0B1B36]">
                    Editing Hospital #{editingHospital.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingHospital(null)}
                    className="text-xs text-slate-600 underline"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <input
                    type="text"
                    required
                    value={editingHospital.provider_code}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        provider_code: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-lg border bg-white font-mono-code"
                  />
                  <input
                    type="text"
                    required
                    value={editingHospital.hospital_name}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        hospital_name: e.target.value,
                      })
                    }
                    className="sm:col-span-2 px-3 py-2 rounded-lg border bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={editingHospital.state}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        state: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-lg border bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={editingHospital.district}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        district: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-lg border bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={editingHospital.city}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        city: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-lg border bg-white"
                  />
                  <input
                    type="text"
                    value={editingHospital.address}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        address: e.target.value,
                      })
                    }
                    className="sm:col-span-2 px-3 py-2 rounded-lg border bg-white"
                  />
                  <input
                    type="text"
                    value={editingHospital.pincode}
                    onChange={(e) =>
                      setEditingHospital({
                        ...editingHospital,
                        pincode: e.target.value,
                      })
                    }
                    className="px-3 py-2 rounded-lg border bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B1B36] text-white text-xs font-bold"
                >
                  Save Changes
                </button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Hospital Name</th>
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 px-3">Pincode</th>
                    <th className="py-2.5 px-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hospitals.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 px-3 font-mono-code font-bold text-[#0B1B36]">
                        {h.provider_code}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        {h.hospital_name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {h.city}, {h.district}, {h.state}
                      </td>
                      <td className="py-2.5 px-3 font-mono-code">
                        {h.pincode || "—"}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingHospital(h)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-semibold"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteHospital(h.id, h.hospital_name)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 font-semibold"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 pt-2">
              <span>Total: {hospTotal.toLocaleString("en-IN")} records</span>
              <div className="space-x-2">
                <button
                  type="button"
                  disabled={hospPage <= 1}
                  onClick={() => setHospPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded border border-slate-300 disabled:opacity-40"
                >
                  Prev
                </button>
                <span>Page {hospPage}</span>
                <button
                  type="button"
                  disabled={hospPage * 20 >= hospTotal}
                  onClick={() => setHospPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded border border-slate-300 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ENQUIRIES MANAGEMENT */}
      {activeTab === "enquiries" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#0B1B36]">
              Customer Insurance Enquiries ({enquiries.length})
            </h3>
            <select
              value={enqFilter}
              onChange={(e) => setEnqFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="in_review">In Review</option>
              <option value="contacted">Contacted</option>
              <option value="quoted">Quoted</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="space-y-3.5">
            {enquiries.map((eq) => {
              const d = enqDrafts[eq.id];
              return (
                <div
                  key={eq.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#9A7223]">
                        #{eq.id} &bull; {eq.provider_name} &bull;{" "}
                        {eq.service_name}
                      </span>
                      <h4 className="font-bold text-base text-[#0B1B36]">
                        {eq.customer_name} ({eq.phone}, {eq.email})
                      </h4>
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(eq.created_at).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{eq.message}</p>
                  {eq.calculator_snapshot && (
                    <div className="text-xs bg-[#FDF8EC] p-2.5 rounded-lg border border-[#C69738]/40 font-mono-code">
                      Attached Quote:{" "}
                      {JSON.stringify(eq.calculator_snapshot)}
                    </div>
                  )}
                  {d && (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 text-xs">
                      <select
                        value={d.status}
                        onChange={(e) =>
                          setEnqDrafts((prev) => ({
                            ...prev,
                            [eq.id]: {
                              ...d,
                              status: e.target.value as AdminEnquiry["status"],
                            },
                          }))
                        }
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white font-semibold"
                      >
                        <option value="new">New</option>
                        <option value="in_review">In Review</option>
                        <option value="contacted">Contacted</option>
                        <option value="quoted">Quoted</option>
                        <option value="closed">Closed</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Status update remark for customer..."
                        value={d.remarks}
                        onChange={(e) =>
                          setEnqDrafts((prev) => ({
                            ...prev,
                            [eq.id]: { ...d, remarks: e.target.value },
                          }))
                        }
                        className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEnquiry(eq.id)}
                        className="px-4 py-2 rounded-lg bg-[#0B1B36] text-white font-bold"
                      >
                        Update Status
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: PROVIDERS & SERVICES */}
      {activeTab === "services" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Add New Provider */}
            <form
              onSubmit={handleCreateProvider}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <h3 className="text-sm font-bold uppercase text-[#0B1B36]">
                Add New Insurance Provider
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Full Provider Name *"
                  value={newProvider.name}
                  onChange={(e) =>
                    setNewProvider((p) => ({ ...p, name: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="Short Name (e.g. Star Health) *"
                  value={newProvider.shortName}
                  onChange={(e) =>
                    setNewProvider((p) => ({ ...p, shortName: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="Category (e.g. Health Insurance)"
                  value={newProvider.category}
                  onChange={(e) =>
                    setNewProvider((p) => ({ ...p, category: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="Tagline"
                  value={newProvider.tagline}
                  onChange={(e) =>
                    setNewProvider((p) => ({ ...p, tagline: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <textarea
                  rows={2}
                  placeholder="Provider overview description..."
                  value={newProvider.description}
                  onChange={(e) =>
                    setNewProvider((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-bold"
              >
                + Add Insurance Provider
              </button>
            </form>

            {/* Add New Service */}
            <form
              onSubmit={handleCreateService}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
            >
              <h3 className="text-sm font-bold uppercase text-[#0B1B36]">
                Add New Service Under Provider
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <select
                  required
                  value={newService.providerId}
                  onChange={(e) =>
                    setNewService((s) => ({ ...s, providerId: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.short_name} &mdash; {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Service Title *"
                  value={newService.title}
                  onChange={(e) =>
                    setNewService((s) => ({ ...s, title: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  required
                  placeholder="Category"
                  value={newService.category}
                  onChange={(e) =>
                    setNewService((s) => ({ ...s, category: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="Short Summary"
                  value={newService.summary}
                  onChange={(e) =>
                    setNewService((s) => ({ ...s, summary: e.target.value }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <textarea
                  rows={2}
                  placeholder="Full service description..."
                  value={newService.description}
                  onChange={(e) =>
                    setNewService((s) => ({
                      ...s,
                      description: e.target.value,
                    }))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-bold"
              >
                + Publish Service
              </button>
            </form>
          </div>

          {editingService && (
            <form
              onSubmit={handleUpdateService}
              className="bg-[#FDF8EC] border border-[#C69738] rounded-2xl p-5 space-y-3"
            >
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-sm text-[#0B1B36]">
                  Edit Service: {editingService.title}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="text-xs underline"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <input
                  type="text"
                  required
                  value={editingService.title}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      title: e.target.value,
                    })
                  }
                  className="px-3 py-2 rounded-lg border bg-white"
                />
                <input
                  type="text"
                  value={editingService.summary}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      summary: e.target.value,
                    })
                  }
                  className="px-3 py-2 rounded-lg border bg-white"
                />
                <textarea
                  rows={3}
                  value={editingService.description}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      description: e.target.value,
                    })
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border bg-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0B1B36] text-white text-xs font-bold"
              >
                Save Service Update
              </button>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Service Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-bold text-[#0B1B36]">
                      {s.provider_short_name}
                    </td>
                    <td className="py-3 px-4 font-semibold">{s.title}</td>
                    <td className="py-3 px-4">{s.category}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setEditingService(s)}
                        className="px-3 py-1 rounded bg-slate-100 hover:bg-slate-200 font-semibold"
                      >
                        Edit Description
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: LIC PLANS & VERIFIED TABULAR RATES */}
      {activeTab === "lic" && (
        <div className="space-y-6">
          {editingPlan && (
            <form
              onSubmit={handleSaveLicPlan}
              className="bg-[#FDF8EC] border border-[#C69738] rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-[#0B1B36]">
                  Configure Plan {editingPlan.plan_number} &mdash;{" "}
                  {editingPlan.name}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="text-xs underline"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="font-semibold block mb-1">
                    Bonus (₹/1000/yr)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingPlan.bonus_rate_per_1000}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        bonus_rate_per_1000: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">FAB (₹/1000)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingPlan.fab_rate_per_1000}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        fab_rate_per_1000: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">
                    Guaranteed Add (₹/1000)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={editingPlan.guaranteed_addition_per_1000}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        guaranteed_addition_per_1000: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">GST Yr 1 (%)</label>
                  <input
                    type="number"
                    step="0.25"
                    value={editingPlan.gst_first_year_pct}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        gst_first_year_pct: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">
                    GST Renewal (%)
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    value={editingPlan.gst_renewal_pct}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        gst_renewal_pct: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1B36] text-white text-xs font-bold"
              >
                <Save className="w-3.5 h-3.5 text-[#D4AF37]" />
                Save LIC Plan Config
              </button>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Bonus / GA</th>
                  <th className="py-3 px-4">GST %</th>
                  <th className="py-3 px-4">Rate Rows</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {licPlans.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono-code font-bold text-[#0B1B36]">
                      {p.plan_number} ({p.legacy_plan_number})
                    </td>
                    <td className="py-3 px-4 font-semibold">{p.name}</td>
                    <td className="py-3 px-4">
                      {p.guaranteed_addition_per_1000 > 0
                        ? `GA ₹${p.guaranteed_addition_per_1000}`
                        : `SRB ₹${p.bonus_rate_per_1000} / FAB ₹${p.fab_rate_per_1000}`}
                    </td>
                    <td className="py-3 px-4">
                      {p.gst_first_year_pct}% / {p.gst_renewal_pct}%
                    </td>
                    <td className="py-3 px-4 font-mono-code">{p.rate_count}</td>
                    <td className="py-3 px-4 space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingPlan(p)}
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-semibold"
                      >
                        Edit Plan Rules
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPlanIdForRates(p.id)}
                        className="px-2.5 py-1 rounded bg-[#FDF8EC] border border-[#C69738] font-semibold"
                      >
                        Manage Rates
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verified Premium Rates Editor */}
          {selectedPlanIdForRates !== null && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-bold text-sm text-[#0B1B36]">
                  Verified Tabular Rates (per ₹1,000 Sum Assured) &mdash; Plan{" "}
                  {licPlans.find((p) => p.id === selectedPlanIdForRates)?.plan_number}
                </h4>
              </div>

              <form
                onSubmit={handleUpsertRate}
                className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200"
              >
                <input
                  type="number"
                  required
                  placeholder="Age"
                  value={newRateForm.age}
                  onChange={(e) =>
                    setNewRateForm((r) => ({ ...r, age: Number(e.target.value) }))
                  }
                  className="px-2.5 py-2 rounded-lg border bg-white"
                />
                <input
                  type="number"
                  required
                  placeholder="Term"
                  value={newRateForm.policyTerm}
                  onChange={(e) =>
                    setNewRateForm((r) => ({
                      ...r,
                      policyTerm: Number(e.target.value),
                    }))
                  }
                  className="px-2.5 py-2 rounded-lg border bg-white"
                />
                <input
                  type="number"
                  required
                  placeholder="PPT"
                  value={newRateForm.ppt}
                  onChange={(e) =>
                    setNewRateForm((r) => ({ ...r, ppt: Number(e.target.value) }))
                  }
                  className="px-2.5 py-2 rounded-lg border bg-white"
                />
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Rate / 1000"
                  value={newRateForm.ratePer1000}
                  onChange={(e) =>
                    setNewRateForm((r) => ({
                      ...r,
                      ratePer1000: Number(e.target.value),
                    }))
                  }
                  className="px-2.5 py-2 rounded-lg border bg-white"
                />
                <input
                  type="text"
                  placeholder="Source note"
                  value={newRateForm.sourceNote}
                  onChange={(e) =>
                    setNewRateForm((r) => ({ ...r, sourceNote: e.target.value }))
                  }
                  className="px-2.5 py-2 rounded-lg border bg-white"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-[#0B1B36] text-white font-bold"
                >
                  Upsert Rate
                </button>
              </form>

              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Age</th>
                      <th className="py-2 px-3">Term</th>
                      <th className="py-2 px-3">PPT</th>
                      <th className="py-2 px-3">Rate / ₹1,000</th>
                      <th className="py-2 px-3">Source Note</th>
                      <th className="py-2 px-3">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {licRates.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 px-3 font-semibold">{r.age}</td>
                        <td className="py-2 px-3">{r.policy_term}</td>
                        <td className="py-2 px-3">{r.ppt}</td>
                        <td className="py-2 px-3 font-mono-code font-bold">
                          ₹{Number(r.rate_per_1000).toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-slate-500">
                          {r.source_note}
                        </td>
                        <td className="py-2 px-3">
                          <button
                            type="button"
                            onClick={() => handleDeleteRate(r.id)}
                            className="text-red-600 hover:underline font-semibold"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: CUSTOMERS */}
      {activeTab === "customers" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-[#0B1B36]">
              Registered Customer Accounts ({customers.length})
            </h3>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={custSearch}
                onChange={(e) => setCustSearch(e.target.value)}
                placeholder="Search customer name, email, city..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Email &amp; Phone</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Enquiries / Submissions</th>
                  <th className="py-2.5 px-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 font-bold text-[#0B1B36]">
                      {c.full_name || "Customer #" + c.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div>{c.email}</div>
                      <div className="text-slate-500">{c.phone || "—"}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {[c.city, c.district, c.state].filter(Boolean).join(", ") ||
                        "—"}
                    </td>
                    <td className="py-2.5 px-3 font-mono-code">
                      {c.enquiry_count} enq &bull; {c.submission_count} hosp
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {new Date(c.created_at).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: AUDIT LOGS */}
      {activeTab === "audit" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-lg font-bold text-[#0B1B36]">
            Recent Security &amp; Administrative Audit Logs
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Entity</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-3 font-mono-code text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-3">
                      {log.actor_email || log.actor_role}
                    </td>
                    <td className="py-2.5 px-3 font-mono-code font-bold text-[#0B1B36]">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-3">
                      {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ""}
                    </td>
                    <td className="py-2.5 px-3 font-mono-code text-slate-600 max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
