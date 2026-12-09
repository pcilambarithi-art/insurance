"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  Phone,
  LogOut,
  User,
  ShieldCheck,
  Building2,
  Calculator,
  Briefcase,
  LayoutDashboard,
} from "lucide-react";
import { OFFICE_PHONE_DISPLAY, OFFICE_PHONE_HREF } from "@/lib/site-config";

export interface NavbarUser {
  userId: number;
  email: string;
  role: "customer" | "admin";
  fullName: string;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Galaxy" },
  { href: "/services", label: "Insurance Services" },
  { href: "/lic-calculator", label: "LIC Calculator" },
  { href: "/hospitals", label: "Hospital Finder" },
  { href: "/contact", label: "Contact Us" },
];

export function Navbar({ initialUser }: { initialUser: NavbarUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<NavbarUser | null>(initialUser);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Subtle Top Service Bar */}
      <div className="bg-[#0B1B36] text-slate-200 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 truncate">
            <span className="inline-flex items-center gap-1.5 text-[#D4AF37] font-semibold shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="sm:hidden">All-India Support</span>
              <span className="hidden sm:inline">
                All-India Policy &amp; Hospital Assistance
              </span>
            </span>
            <span className="hidden md:inline text-slate-400">|</span>
            <span className="hidden md:inline text-slate-300 truncate">
              LIC &amp; Oriental Insurance Customer Support Desk
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/hospitals"
              className="hidden sm:inline-flex items-center gap-1 hover:text-[#D4AF37] transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              10,891+ Hospitals Directory
            </Link>
            <a
              href={OFFICE_PHONE_HREF}
              className="inline-flex items-center gap-1 font-medium text-white hover:text-[#D4AF37] transition-colors"
            >
              <Phone className="w-3 h-3 text-[#D4AF37]" />
              {OFFICE_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-[#0B1B36] flex items-center justify-center border border-[#C69738]/40 shadow-sm group-hover:border-[#C69738] transition-colors">
            <svg
              viewBox="0 0 36 36"
              className="w-6 h-6"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 3L30 8.5V17.5C30 25.1 24.9 31.1 18 33C11.1 31.1 6 25.1 6 17.5V8.5L18 3Z"
                stroke="#D4AF37"
                strokeWidth="2.2"
                fill="rgba(212,175,55,0.12)"
              />
              <path
                d="M18 10L20.2 15.2L25.5 16L21.3 19.6L22.5 25L18 22L13.5 25L14.7 19.6L10.5 16L15.8 15.2L18 10Z"
                fill="#D4AF37"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <span className="block font-display font-bold text-lg tracking-tight text-[#0B1B36]">
              GALAXY <span className="text-[#C69738]">INSURANCE</span>
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Insurance &amp; Network Care
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#0B1B36] text-white"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#0B1B36]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth / Portal Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors border ${
                    pathname.startsWith("/admin")
                      ? "bg-[#C69738] text-[#0B1B36] border-[#C69738]"
                      : "bg-[#FDF8EC] text-[#0B1B36] border-[#C69738]/50 hover:bg-[#C69738]/20"
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Admin Dashboard
                </Link>
              )}
              <Link
                href="/profile"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  pathname.startsWith("/profile")
                    ? "bg-[#0B1B36] text-white border-[#0B1B36]"
                    : "bg-white text-[#0B1B36] border-slate-300 hover:border-[#0B1B36]"
                }`}
              >
                <User className="w-4 h-4 text-[#C69738]" />
                <span className="max-w-[120px] truncate">{user.fullName || "Profile"}</span>
              </Link>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-semibold text-[#0B1B36] hover:bg-slate-100 transition-colors"
              >
                Customer Login
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#0B1B36] text-white hover:bg-[#13294B] border border-[#C69738]/40 shadow-xs transition-all"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2.5 rounded-xl border border-slate-200 text-[#0B1B36] hover:bg-slate-100"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg">
          <div className="grid grid-cols-1 gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between ${
                    active
                      ? "bg-[#0B1B36] text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.href === "/hospitals" && (
                    <Building2 className="w-4 h-4 text-[#C69738]" />
                  )}
                  {item.href === "/lic-calculator" && (
                    <Calculator className="w-4 h-4 text-[#C69738]" />
                  )}
                  {item.href === "/services" && (
                    <Briefcase className="w-4 h-4 text-[#C69738]" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#FDF8EC] border border-[#C69738]/60 text-[#0B1B36] font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Admin Dashboard
                  </Link>
                )}
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0B1B36] text-white font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4 text-[#D4AF37]" />
                  Customer Profile ({user.fullName})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 rounded-xl border border-red-200 text-red-700 font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 text-center text-sm font-semibold text-[#0B1B36]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 px-3 rounded-xl bg-[#0B1B36] text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
