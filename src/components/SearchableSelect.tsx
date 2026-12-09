"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X, Check } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  count?: number;
}

interface SearchableSelectProps {
  id?: string;
  label: string;
  stepBadge?: string;
  placeholder: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
  allowCustom?: boolean;
  emptyMessage?: string;
}

export function SearchableSelect({
  id,
  label,
  stepBadge,
  placeholder,
  options,
  value,
  onChange,
  disabled = false,
  loading = false,
  allowCustom = false,
  emptyMessage = "No matching options found",
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [queryText, setQueryText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    } else if (!open) {
      setQueryText("");
    }
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, queryText]);

  const selectedOption = useMemo(
    () =>
      options.find((o) => o.value.toLowerCase() === value.toLowerCase()) ||
      (value ? { value, label: value } : null),
    [options, value]
  );

  const exactExists = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return q ? options.some((o) => o.label.toLowerCase() === q) : true;
  }, [options, queryText]);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex items-center justify-between mb-1.5">
        <label
          htmlFor={id}
          className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] flex items-center gap-2"
        >
          {stepBadge && (
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#0B1B36] text-[#D4AF37] text-[10px] font-bold">
              {stepBadge}
            </span>
          )}
          {label}
        </label>
        {options.length > 0 && !disabled && (
          <span className="text-[11px] text-slate-500 font-medium">
            {options.length} available
          </span>
        )}
      </div>

      <div className="relative">
        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (!disabled) setOpen((prev) => !prev);
          }}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={`w-full min-h-[46px] px-3.5 py-2.5 text-left rounded-xl border transition-all flex items-center justify-between gap-2 text-sm ${
            disabled
              ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
              : open
                ? "bg-white border-[#C69738] ring-2 ring-[#C69738]/20 text-slate-900 shadow-sm"
                : "bg-white border-slate-300 hover:border-[#1E3A5F] text-slate-900"
          }`}
        >
          <span className="truncate font-medium">
            {loading
              ? "Loading options..."
              : selectedOption
                ? selectedOption.label
                : placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label={`Clear ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                  setOpen(false);
                }}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </span>
            )}
            <ChevronDown
              className={`w-4 h-4 text-slate-500 transition-transform ${
                open ? "rotate-180 text-[#0B1B36]" : ""
              }`}
            />
          </span>
        </button>

        {open && !disabled && (
          <div className="absolute left-0 right-0 z-50 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="p-2 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={inputRef}
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setOpen(false);
                    if (e.key === "Enter" && filteredOptions.length > 0) {
                      e.preventDefault();
                      onChange(filteredOptions[0].value);
                      setOpen(false);
                    } else if (
                      e.key === "Enter" &&
                      allowCustom &&
                      queryText.trim()
                    ) {
                      e.preventDefault();
                      onChange(queryText.trim());
                      setOpen(false);
                    }
                  }}
                  placeholder={`Type to search ${label.toLowerCase()}...`}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#C69738]"
                />
              </div>
            </div>

            <ul
              role="listbox"
              className="max-h-64 overflow-y-auto divide-y divide-slate-50 py-1"
            >
              {allowCustom && queryText.trim() && !exactExists && (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(queryText.trim());
                      setOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-sm bg-[#FDF8EC] hover:bg-[#f9efcf] text-[#0B1B36] font-medium flex items-center justify-between"
                  >
                    <span>Use &ldquo;{queryText.trim()}&rdquo;</span>
                    <span className="text-[11px] uppercase font-bold text-[#9a7223]">
                      Custom Entry
                    </span>
                  </button>
                </li>
              )}

              {filteredOptions.length === 0 ? (
                <li className="px-4 py-4 text-center text-xs text-slate-500">
                  {emptyMessage}
                </li>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected =
                    opt.value.toLowerCase() === value.toLowerCase();
                  return (
                    <li key={opt.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                          isSelected
                            ? "bg-[#0B1B36] text-white font-semibold"
                            : "hover:bg-slate-50 text-slate-800"
                        }`}
                      >
                        <span className="truncate flex items-center gap-2">
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                          {opt.label}
                        </span>
                        {typeof opt.count === "number" && (
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                              isSelected
                                ? "bg-white/15 text-[#D4AF37]"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {opt.count.toLocaleString("en-IN")}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
