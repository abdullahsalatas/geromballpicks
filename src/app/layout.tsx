import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SiteBackdrop } from "@/components/site/site-backdrop";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getNavData, getSearchIndex } from "@/domains/catalog/repository";
import { siteUrl } from "@/lib/layout";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-jakarta", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "GEROMBALL Picks — Barang 'worth it' pilihan talent & warganet", template: "%s — GEROMBALL Picks" },
  description: "Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia. Diranking tanpa buzzer di 4 kategori: Wellness, Sleeping, Fashion, Electronics & Gadgets.",
  applicationName: "GEROMBALL Picks",
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "id_ID", siteName: "GEROMBALL Picks" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [searchIndex, nav] = await Promise.all([getSearchIndex(), getNavData()]);
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="relative isolate overflow-x-clip">
        <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 font-semibold text-[var(--ink-inverse)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Langsung ke konten
        </a>
        <SiteBackdrop />
        <SiteHeader searchIndex={searchIndex} nav={nav} />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
