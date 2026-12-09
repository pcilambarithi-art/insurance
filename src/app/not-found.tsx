import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
      <div className="w-16 h-16 rounded-2xl bg-[#0B1B36] text-[#D4AF37] flex items-center justify-center mx-auto">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <h1 className="font-display text-3xl font-bold text-[#0B1B36]">
        Page Not Found
      </h1>
      <p className="text-sm text-slate-600">
        The requested Galaxy Insurance page could not be located. Return to our
        home page, LIC calculator, or Network Hospital Finder.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1B36] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
          Go to Home
        </Link>
        <Link
          href="/hospitals"
          className="px-5 py-2.5 rounded-xl border border-[#C69738] text-[#0B1B36] text-xs font-bold"
        >
          Find Network Hospitals
        </Link>
      </div>
    </div>
  );
}
