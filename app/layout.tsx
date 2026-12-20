import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getMeta, searchIndex, getGoals } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

const jost = localFont({
  src: [{ path: "../assets/fonts/jost-latin.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-jost",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

const jetbrains = localFont({
  src: [{ path: "../assets/fonts/jetbrains-mono-latin.woff2", weight: "100 800", style: "normal" }],
  variable: "--font-jetbrains",
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "SDG Map: how every country is doing on the Global Goals", template: "%s | SDG Map" },
  description:
    "An interactive map of the UN Sustainable Development Goals. SDG Index scores, goal ratings, trends and indicators for 193 countries, from the Sustainable Development Report 2026.",
  openGraph: { type: "website", siteName: "SDG Map", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#FBFBF9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const meta = getMeta();
  const goals = getGoals().map((g) => ({ id: g.id, title: g.title, color: g.color }));
  return (
    <html lang="en" className={`${jost.variable} ${jetbrains.variable}`}>
      <body className="min-h-dvh flex flex-col bg-paper text-ink antialiased">
        <a
          href="#main"
          className="fixed left-3 top-3 z-50 -translate-y-24 bg-ink px-4 py-2 text-label text-paper transition-transform duration-150 focus:translate-y-0"
        >
          Skip to content
        </a>
        <SiteHeader countries={searchIndex()} goals={goals} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter meta={meta} />
      </body>
    </html>
  );
}
