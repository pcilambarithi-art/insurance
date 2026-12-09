import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Playfair_Display, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getSession } from "@/lib/auth";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GALAXY INSURANCE | Insurance Advisory, LIC Calculator & PAN India Hospital Finder",
    template: "%s | GALAXY INSURANCE",
  },
  description:
    "Galaxy Insurance provides LIC and Oriental Insurance customer assistance, verified LIC premium estimation, and an integrated PAN India Network Hospital directory across 10,890+ hospitals.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B1B36",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  return (
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} ${mono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A] antialiased">
        <Navbar initialUser={session} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
