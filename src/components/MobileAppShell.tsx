"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Building2,
  Calculator,
  Briefcase,
  User,
  Download,
  X,
  Share,
} from "lucide-react";
import type { NavbarUser } from "./Navbar";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function MobileAppShell({ initialUser }: { initialUser: NavbarUser | null }) {
  const pathname = usePathname();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const alreadyDismissed =
      window.sessionStorage.getItem("galaxy_install_dismissed") === "1";

    if (isStandalone || alreadyDismissed) return;

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    // Show concise iOS Safari Add-to-Home-Screen tip on mobile iOS when not installed
    const ua = window.navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari) {
      setShowIosTip(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  async function handleInstallClick() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  }

  function dismissBanner() {
    setDismissedBanner(true);
    setInstallPrompt(null);
    setShowIosTip(false);
    window.sessionStorage.setItem("galaxy_install_dismissed", "1");
  }

  const accountHref = initialUser
    ? initialUser.role === "admin"
      ? "/admin"
      : "/profile"
    : "/login";

  const tabs = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    {
      href: "/hospitals",
      label: "Hospitals",
      icon: Building2,
      match: (p: string) => p.startsWith("/hospitals"),
    },
    {
      href: "/lic-calculator",
      label: "LIC Calc",
      icon: Calculator,
      match: (p: string) => p.startsWith("/lic-calculator"),
    },
    {
      href: "/services",
      label: "Services",
      icon: Briefcase,
      match: (p: string) => p.startsWith("/services"),
    },
    {
      href: accountHref,
      label: initialUser ? (initialUser.role === "admin" ? "Admin" : "Profile") : "Login",
      icon: User,
      match: (p: string) =>
        p.startsWith("/profile") ||
        p.startsWith("/admin") ||
        p.startsWith("/login") ||
        p.startsWith("/register"),
    },
  ];

  return (
    <>
      {/* Install App Prompt Banner (Mobile / Chromium PWA & iOS Add to Home Screen) */}
      {!dismissedBanner && (installPrompt || showIosTip) && (
        <div className="no-print fixed bottom-[72px] md:bottom-5 left-3 right-3 md:left-auto md:right-5 md:max-w-sm z-40 rounded-2xl bg-[#0B1B36] text-white border border-[#D4AF37]/60 shadow-2xl p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png"
              alt="Galaxy Insurance"
              className="w-10 h-10 rounded-xl shrink-0 border border-[#D4AF37]/40"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#D4AF37] truncate">
                GALAXY INSURANCE App
              </div>
              {installPrompt ? (
                <div className="text-[11px] text-slate-200 leading-snug">
                  Install for one-tap access on mobile &amp; desktop.
                </div>
              ) : (
                <div className="text-[11px] text-slate-200 leading-snug flex items-center gap-1 flex-wrap">
                  <span>Tap</span>
                  <Share className="w-3.5 h-3.5 text-[#D4AF37] inline" />
                  <span>then &ldquo;Add to Home Screen&rdquo;.</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#D4AF37] text-[#0B1B36] text-xs font-bold active:scale-95 transition-transform"
              >
                <Download className="w-3.5 h-3.5" />
                Install
              </button>
            )}
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss install prompt"
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom App Tab Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(11,27,54,0.08)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="grid grid-cols-5 h-16">
          {tabs.map((tab) => {
            const IconComp = tab.icon;
            const active = tab.match(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors active:scale-95 ${
                  active
                    ? "text-[#0B1B36]"
                    : "text-slate-500 hover:text-[#0B1B36]"
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active ? "bg-[#0B1B36] text-[#D4AF37]" : ""
                  }`}
                >
                  <IconComp className="w-4 h-4" />
                </span>
                <span className={active ? "font-bold text-[#0B1B36]" : ""}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
