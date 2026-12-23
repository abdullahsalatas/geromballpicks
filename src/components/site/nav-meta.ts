import { HeartPulse, Headphones, Moon, Shirt, type LucideIcon } from "lucide-react";
import type { CategorySlug } from "@/domains/catalog/types";

/** Menu-only copy: one short line per category so the dropdown rows never wrap. */
export const CATEGORY_NAV: Record<CategorySlug, { icon: LucideIcon; blurb: string }> = {
  wellness: { icon: HeartPulse, blurb: "Hidrasi, suplemen & alat recovery harian." },
  sleeping: { icon: Moon, blurb: "Bantal, sprei adem & lampu tidur." },
  fashion: { icon: Shirt, blurb: "Kaos, sepatu & jam yang awet dipake." },
  "electronics-gadgets": { icon: Headphones, blurb: "Audio, desk setup & travel tech." },
};

export type NavSection = "picks" | "kategori" | "talent" | "about" | null;

export function activeSection(path: string): NavSection {
  if (path === "/") return "picks";
  if (path.startsWith("/c/")) return "kategori";
  if (path.startsWith("/talent")) return "talent";
  if (path.startsWith("/about")) return "about";
  return null;
}
