"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  MapPin,
  Search,
  RotateCcw,
  LayoutGrid,
  Table2,
  ChevronLeft,
  ChevronRight,
  Info,
  PlusCircle,
} from "lucide-react";
import { SearchableSelect, SelectOption } from "./SearchableSelect";

export interface HospitalRecord {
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
}

interface HospitalFinderClientProps {
  initialStates: { id: number; name: string; hospital_count: number }[];
  initialItems: HospitalRecord[];
  initialTotalCount: number;
}

export function HospitalFinderClient({
  initialStates,
  initialItems,
  initialTotalCount,
}: HospitalFinderClientProps) {
  const [stateOptions, setStateOptions] = useState<SelectOption[]>(
    initialStates.map((s) => ({
      value: s.name,
      label: s.name,
      count: s.hospital_count,
    }))
  );
  const [districtOptions, setDistrictOptions] = useState<SelectOption[]>([]);
  const [cityOptions, setCityOptions] = useState<SelectOption[]>([]);

  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pincodeFilter, setPincodeFilter] = useState("");
  const [sortBy, setSortBy] = useState("name_asc");
  const [pageSize, setPageSize] = useState(24);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const [items, setItems] = useState<HospitalRecord[]>(initialItems);
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [totalPages, setTotalPages] = useState(
    Math.max(1, Math.ceil(initialTotalCount / 24))
  );
  const [queryTimeMs, setQueryTimeMs] = useState<number | null>(null);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const firstRenderRef = useRef(true);

  const fetchHospitals = useCallback(
    async (opts?: { pageOverride?: number }) => {
      const targetPage = opts?.pageOverride ?? page;
      setLoadingHospitals(true);
      try {
        const params = new URLSearchParams();
        if (selectedState) params.set("state", selectedState);
        if (selectedDistrict) params.set("district", selectedDistrict);
        if (selectedCity) params.set("city", selectedCity);
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (pincodeFilter.trim()) params.set("pincode", pincodeFilter.trim());
        params.set("sort", sortBy);
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));

        const res = await fetch(`/api/hospitals?${params.toString()}`);
        const json = await res.json();
        if (res.ok) {
          setItems(json.items || []);
          setTotalCount(json.totalCount ?? 0);
          setTotalPages(json.totalPages ?? 1);
          setQueryTimeMs(json.queryTimeMs ?? null);
        }
      } catch (err) {
        console.error("Failed to load hospitals:", err);
      } finally {
        setLoadingHospitals(false);
      }
    },
    [
      selectedState,
      selectedDistrict,
      selectedCity,
      searchQuery,
      pincodeFilter,
      sortBy,
      pageSize,
      page,
    ]
  );

  // Debounced fetch when search/filter controls change
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchHospitals();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchHospitals]);

  async function handleStateChange(nextState: string) {
    setSelectedState(nextState);
    setSelectedDistrict("");
    setSelectedCity("");
    setDistrictOptions([]);
    setCityOptions([]);
    setPage(1);

    if (!nextState) return;
    setLoadingDistricts(true);
    try {
      const res = await fetch(
        `/api/hospitals/filters?state=${encodeURIComponent(nextState)}`
      );
      const json = await res.json();
      if (res.ok) {
        if (Array.isArray(json.states)) {
          setStateOptions(
            json.states.map(
              (s: { name: string; hospital_count: number }) => ({
                value: s.name,
                label: s.name,
                count: s.hospital_count,
              })
            )
          );
        }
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

  async function handleDistrictChange(nextDistrict: string) {
    setSelectedDistrict(nextDistrict);
    setSelectedCity("");
    setCityOptions([]);
    setPage(1);

    if (!nextDistrict || !selectedState) return;
    setLoadingCities(true);
    try {
      const res = await fetch(
        `/api/hospitals/filters?state=${encodeURIComponent(selectedState)}&district=${encodeURIComponent(nextDistrict)}`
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

  function handleCityChange(nextCity: string) {
    setSelectedCity(nextCity);
    setPage(1);
  }

  function handleClearAll() {
    setSelectedState("");
    setSelectedDistrict("");
    setSelectedCity("");
    setDistrictOptions([]);
    setCityOptions([]);
    setSearchQuery("");
    setPincodeFilter("");
    setSortBy("name_asc");
    setPage(1);
  }

  const hasActiveFilters = Boolean(
    selectedState ||
      selectedDistrict ||
      selectedCity ||
      searchQuery.trim() ||
      pincodeFilter.trim()
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Verification Disclaimer Banner */}
      <div className="rounded-2xl bg-[#FDF8EC] border border-[#C69738]/50 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#0B1B36]">
        <Info className="w-5 h-5 text-[#C69738] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Important Cashless Verification Notice:</strong> All hospital
          records shown below are preserved accurately from the Galaxy PAN India
          Network Hospitals directory. Listing here does not guarantee automatic
          cashless approval under every insurer or policy variant; actual network
          cashless eligibility must be confirmed with your insurer or TPA before
          hospitalization.
        </p>
      </div>

      {/* Filter & Search Control Box */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#0B1B36]">
              Filter by Dependent Location or Direct Search
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select State &rarr; District &rarr; Place / City sequentially, or search
              directly by Hospital Name, Provider Code, or Pincode.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Filters
            </button>
          )}
        </div>

        {/* 3 Dependent Searchable Dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SearchableSelect
            id="finder-state"
            stepBadge="STEP 1"
            label="Select State"
            placeholder="Search or select state..."
            options={stateOptions}
            value={selectedState}
            onChange={handleStateChange}
          />

          <SearchableSelect
            id="finder-district"
            stepBadge="STEP 2"
            label="Select District"
            placeholder={
              selectedState ? "Search or select district..." : "Select State first..."
            }
            options={districtOptions}
            value={selectedDistrict}
            onChange={handleDistrictChange}
            disabled={!selectedState}
            loading={loadingDistricts}
          />

          <SearchableSelect
            id="finder-city"
            stepBadge="STEP 3"
            label="Select Place / City"
            placeholder={
              selectedDistrict
                ? "Search or select place / city..."
                : "Select District first..."
            }
            options={cityOptions}
            value={selectedCity}
            onChange={handleCityChange}
            disabled={!selectedDistrict}
            loading={loadingCities}
          />
        </div>

        {/* Direct Search Bar + Pincode + Sort */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 pt-2 border-t border-slate-100">
          <div className="md:col-span-6">
            <label
              htmlFor="direct-hospital-search"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Direct Search (Hospital Name, Provider Code, City, District, State, Pincode)
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="direct-hospital-search"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g., Apollo, HIS-01486, Kumbakonam, 612001..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="pincode-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Pincode Filter
            </label>
            <input
              id="pincode-filter"
              type="text"
              value={pincodeFilter}
              onChange={(e) => {
                setPincodeFilter(e.target.value);
                setPage(1);
              }}
              placeholder="e.g., 612001"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#C69738]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="sort-hospitals"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Sort Results
            </label>
            <select
              id="sort-hospitals"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
            >
              <option value="name_asc">Name (A &ndash; Z)</option>
              <option value="name_desc">Name (Z &ndash; A)</option>
              <option value="code_asc">Provider Code</option>
              <option value="city_asc">City / Place</option>
              <option value="state_asc">State</option>
              <option value="sno_asc">Excel S.No</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="page-size-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Per Page
            </label>
            <select
              id="page-size-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#C69738]"
            >
              <option value={12}>12 rows</option>
              <option value={24}>24 rows</option>
              <option value={48}>48 rows</option>
              <option value={96}>96 rows</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B1B36] text-white text-xs font-bold">
            <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
            {totalCount.toLocaleString("en-IN")} Matching Hospital
            {totalCount === 1 ? "" : "s"}
          </span>
          {queryTimeMs !== null && (
            <span className="text-xs text-slate-500">
              Retrieved in {queryTimeMs} ms
            </span>
          )}
          {loadingHospitals && (
            <span className="text-xs font-semibold text-[#C69738] animate-pulse">
              Updating results...
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === "cards"
                  ? "bg-[#0B1B36] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === "table"
                  ? "bg-[#0B1B36] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table
            </button>
          </div>

          <Link
            href="/profile#add-hospital"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF8EC] border border-[#C69738]/50 text-xs font-bold text-[#0B1B36] hover:bg-[#f8ecc8]"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#C69738]" />
            Add Missing Hospital
          </Link>
        </div>
      </div>

      {/* Results Area */}
      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-[#0B1B36]">
            No Matching Hospitals Found
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing a specific city or district filter, searching by partial
            hospital name or pincode, or submitting an unlisted hospital from your
            Customer Profile.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleClearAll}
              className="px-4 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold"
            >
              Reset All Filters
            </button>
            <Link
              href="/profile#add-hospital"
              className="px-4 py-2 rounded-xl border border-[#C69738] text-[#0B1B36] text-xs font-bold"
            >
              Submit New Hospital
            </Link>
          </div>
        </div>
      ) : viewMode === "table" ? (
        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-[#0B1B36] text-white text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Provider Code</th>
                <th className="py-3.5 px-4">Hospital Name</th>
                <th className="py-3.5 px-4">Full Address</th>
                <th className="py-3.5 px-4">City / Place</th>
                <th className="py-3.5 px-4">District</th>
                <th className="py-3.5 px-4">State</th>
                <th className="py-3.5 px-4">Pincode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono-code text-xs font-bold text-[#0B1B36] whitespace-nowrap">
                    <span className="px-2 py-1 rounded-md bg-[#FDF8EC] border border-[#C69738]/40">
                      {h.provider_code}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#0B1B36]">
                    {h.hospital_name}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 max-w-sm">
                    {h.address || "Address not listed in directory"}
                  </td>
                  <td className="py-3 px-4 text-slate-800 whitespace-nowrap">
                    {h.city}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {h.district}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {h.state}
                  </td>
                  <td className="py-3 px-4 font-mono-code text-xs text-slate-700 whitespace-nowrap">
                    {h.pincode || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* Card Grid (Always rendered on mobile/tablet, and default on desktop when viewMode==='cards') */}
      {items.length > 0 && (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${
            viewMode === "table" ? "md:hidden" : ""
          }`}
        >
          {items.map((h) => (
            <article
              key={h.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:border-[#C69738]/70 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FDF8EC] border border-[#C69738]/40 font-mono-code text-xs font-bold text-[#0B1B36]">
                    {h.provider_code}
                  </span>
                  {h.pincode && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 font-mono-code text-[11px] font-semibold text-slate-700">
                      PIN: {h.pincode}
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-base text-[#0B1B36] leading-snug">
                  {h.hospital_name}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C69738] shrink-0 mt-0.5" />
                  <span>{h.address || "Full street address unavailable"}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="block text-slate-400 uppercase font-semibold">
                    City / Place
                  </span>
                  <span className="font-semibold text-slate-800">{h.city}</span>
                </div>
                <div>
                  <span className="block text-slate-400 uppercase font-semibold">
                    District
                  </span>
                  <span className="font-semibold text-slate-800">{h.district}</span>
                </div>
                <div>
                  <span className="block text-slate-400 uppercase font-semibold">
                    State
                  </span>
                  <span className="font-semibold text-slate-800">{h.state}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 px-5 py-3.5">
          <div className="text-xs text-slate-600">
            Page <strong>{page}</strong> of{" "}
            <strong>{totalPages.toLocaleString("en-IN")}</strong> &bull; Total{" "}
            <strong>{totalCount.toLocaleString("en-IN")}</strong> hospitals
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0B1B36] text-white text-xs font-semibold hover:bg-[#13294B] disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
