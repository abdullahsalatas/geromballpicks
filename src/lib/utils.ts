import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "Rp 649.000" — storefront price format (JetBrains Mono, tabular). */
export function formatRupiah(n: number): string {
  return `Rp ${Math.round(n).toLocaleString("id-ID")}`;
}

/** Compact mobile price: "Rp 649K", "Rp 4,29Jt". */
export function formatRupiahCompact(n: number): string {
  if (n >= 1_000_000) {
    const jt = Math.floor((n / 1_000_000) * 100) / 100;
    return `Rp ${jt.toLocaleString("id-ID", { maximumFractionDigits: 2 })}Jt`;
  }
  return `Rp ${Math.round(n / 1000)}K`;
}

export function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function formatDateId(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS[m - 1] ?? ""} ${y}`;
}
