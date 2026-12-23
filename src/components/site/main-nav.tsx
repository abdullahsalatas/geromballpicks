"use client";

import * as NavigationMenu from "@radix-ui/react-navigation-menu";
import { ArrowRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { NavData } from "@/domains/catalog/view";
import { cn, formatRupiah } from "@/lib/utils";
import { CATEGORY_NAV, type NavSection } from "./nav-meta";

const FINE_HOVER = "[@media(hover:hover)_and_(pointer:fine)]";

/**
 * Top-level pill. Active route = solid green pill with #052E16 ink (the old GooeyNav active state);
 * open trigger = quiet white wash. Colour-only transition, no movement: this is a high-frequency
 * control (Emil §6.1), so the target never shifts.
 */
function pill(active: boolean) {
  return cn(
    "inline-flex h-9 cursor-pointer items-center gap-1 rounded-full px-3.5 text-[13.5px] font-semibold whitespace-nowrap outline-none select-none",
    "transition-colors duration-[var(--dur-hover)] ease-out",
    active
      ? "bg-accent text-accent-ink"
      : cn("text-ink-2 data-[state=open]:bg-hover data-[state=open]:text-ink", `${FINE_HOVER}:hover:text-ink`),
  );
}

/** Row inside a dropdown. Inset radius 14 = panel 22 − padding 8 (concentric, DESIGN_SYSTEM §3.1). */
const ROW = cn(
  "group/row flex items-center gap-3 rounded-[14px] outline-none",
  "transition-colors duration-[var(--dur-hover)] ease-out",
  `${FINE_HOVER}:hover:bg-hover focus-visible:bg-hover`,
);

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <NavigationMenu.Content
      className={cn(
        // Absolute under the centred nav shell; `translate` (not `transform`) centres it so the
        // keyframes can own `transform`. The ::before strip bridges the gap for the pointer.
        "nav-panel absolute top-full left-1/2 z-50 mt-3.5 -translate-x-1/2 rounded-[22px] p-2",
        "before:absolute before:inset-x-0 before:-top-4 before:h-4 before:content-['']",
        className,
      )}
    >
      {children}
    </NavigationMenu.Content>
  );
}

export function MainNav({ nav, section }: { nav: NavData; section: NavSection }) {
  return (
    <NavigationMenu.Root aria-label="Navigasi utama" delayDuration={120} className="relative z-40 max-md:hidden">
      <NavigationMenu.List className="nav-shell flex items-center gap-0.5 rounded-full p-1">
        <NavigationMenu.Item>
          <NavigationMenu.Link asChild active={section === "picks"}>
            <Link href="/" className={pill(section === "picks")}>
              Picks
            </Link>
          </NavigationMenu.Link>
        </NavigationMenu.Item>

        <NavigationMenu.Item value="kategori">
          <NavigationMenu.Trigger className={pill(section === "kategori")}>
            Kategori
            <ChevronDown aria-hidden className="nav-chevron size-3.5 opacity-70" strokeWidth={2.4} />
          </NavigationMenu.Trigger>
          <Panel className="grid w-[680px] grid-cols-[1fr_248px] gap-2">
            <ul className="flex flex-col gap-0.5">
              {nav.categories.map((c) => {
                const { icon: Icon, blurb } = CATEGORY_NAV[c.slug];
                return (
                  <li key={c.slug}>
                    <NavigationMenu.Link asChild>
                      <Link href={`/c/${c.slug}`} className={cn(ROW, "p-2.5")}>
                        <span
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-specular bg-well text-ink-2",
                            "transition-colors duration-[var(--dur-hover)] ease-out",
                            `${FINE_HOVER}:group-hover/row:text-accent-link group-focus-visible/row:text-accent-link`,
                          )}
                        >
                          <Icon aria-hidden className="size-[18px]" strokeWidth={2} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[14px] font-semibold text-ink">{c.name}</span>
                          <span className="block truncate text-[13px] text-ink-2">{blurb}</span>
                        </span>
                      </Link>
                    </NavigationMenu.Link>
                  </li>
                );
              })}
            </ul>

            {nav.spotlight && (
              <NavigationMenu.Link asChild>
                <Link
                  href={`/p/${nav.spotlight.slug}`}
                  className={cn(
                    "group/spot flex flex-col overflow-hidden rounded-[14px] border border-specular bg-card outline-none",
                    "transition-colors duration-[var(--dur-hover)] ease-out",
                    `${FINE_HOVER}:hover:border-strong focus-visible:border-strong`,
                  )}
                >
                  <span className="relative block aspect-[16/11] w-full">
                    <Image src={nav.spotlight.image} alt="" fill sizes="248px" className="photo" />
                  </span>
                  <span className="flex flex-1 flex-col gap-1 p-3">
                    <span className="text-[14px] leading-snug font-semibold text-ink">{nav.spotlight.name}</span>
                    <span className="line-clamp-2 text-[12.5px] leading-snug text-ink-2">{nav.spotlight.vouch}</span>
                    <span className="mt-auto flex items-center justify-between pt-1.5">
                      <span className="mono text-[13px] font-bold text-ink">{formatRupiah(nav.spotlight.priceIdr)}</span>
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent-link">
                        Lihat
                        <ArrowRight aria-hidden className="size-3.5" strokeWidth={2.4} />
                      </span>
                    </span>
                  </span>
                </Link>
              </NavigationMenu.Link>
            )}
          </Panel>
        </NavigationMenu.Item>

        <NavigationMenu.Item value="talent">
          <NavigationMenu.Trigger className={pill(section === "talent")}>
            Talent Lockers
            <ChevronDown aria-hidden className="nav-chevron size-3.5 opacity-70" strokeWidth={2.4} />
          </NavigationMenu.Trigger>
          <Panel className="w-[520px]">
            <ul className="grid grid-cols-2 gap-0.5">
              {nav.talents.map((t) => (
                <li key={t.slug}>
                  <NavigationMenu.Link asChild>
                    <Link href={`/talent/${t.slug}`} className={cn(ROW, "p-2")}>
                      <Image src={t.portrait} alt="" width={40} height={40} sizes="40px" className="photo size-10 shrink-0 rounded-[10px]" />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold text-ink">{t.name}</span>
                        <span className="block truncate text-[12.5px] text-ink-2">{t.role}</span>
                      </span>
                    </Link>
                  </NavigationMenu.Link>
                </li>
              ))}
              <li>
                <NavigationMenu.Link asChild>
                  <Link href="/talent" className={cn(ROW, "h-full min-h-14 justify-center p-2 text-[13.5px] font-semibold text-accent-link")}>
                    Lihat semua {nav.talents.length} talent
                    <ArrowRight aria-hidden className="size-3.5" strokeWidth={2.4} />
                  </Link>
                </NavigationMenu.Link>
              </li>
            </ul>
          </Panel>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Link asChild active={section === "about"}>
            <Link href="/about" className={pill(section === "about")}>
              Anti-Buzzer
            </Link>
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
    </NavigationMenu.Root>
  );
}
