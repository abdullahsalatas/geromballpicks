"use client";

import { ArrowRight, Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { NavData } from "@/domains/catalog/view";
import { CloseButton } from "@/components/ui/close-button";
import { cn } from "@/lib/utils";
import { CATEGORY_NAV, type NavSection } from "./nav-meta";

/**
 * <768px menu: native <dialog>.showModal() bottom sheet reusing the product drawer's
 * `overlay drawer` styles (focus trap, Esc, inert page, focus restore, 260ms in / 200ms out,
 * reduced-motion fade). Any link tap closes the sheet before navigating.
 */
export function MobileNav({ nav, section }: { nav: NavData; section: NavSection }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  const direct = [
    { href: "/", label: "Picks", key: "picks" },
    { href: "/about", label: "Anti-Buzzer", key: "about" },
  ] as const;

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-haspopup="dialog"
        aria-label="Buka menu"
        className="btn btn-ghost btn-md size-11 px-0 md:hidden"
      >
        <Menu aria-hidden className="size-5" strokeWidth={2} />
      </button>

      <dialog
        ref={ref}
        aria-label="Menu"
        className="overlay drawer md:hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) close();
        }}
      >
        <div className="flex h-full flex-col overflow-hidden rounded-t-xl border-t border-specular bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-specular py-2 pr-3 pl-5">
            <span className="text-base font-bold">Menu</span>
            <CloseButton onClick={close} label="Tutup menu" />
          </div>

          <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-10">
            <ul className="grid grid-cols-2 gap-2">
              {direct.map((d) => {
                const active = section === d.key;
                return (
                  <li key={d.href}>
                    <Link
                      href={d.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center justify-center rounded-sm text-md",
                        active ? "bg-accent-bright font-bold text-accent-ink" : "border border-specular bg-well font-semibold text-ink active:bg-hover",
                      )}
                    >
                      {d.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <h2 className="mt-6 mb-2 px-1 text-sm font-semibold text-ink-2">Kategori</h2>
            <ul className="flex flex-col gap-1">
              {nav.categories.map((c) => {
                const { icon: Icon, blurb } = CATEGORY_NAV[c.slug];
                return (
                  <li key={c.slug}>
                    <Link href={`/c/${c.slug}`} className="flex min-h-14 items-center gap-3 rounded-sm p-2 active:bg-hover">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xs border border-specular bg-well text-ink-2">
                        <Icon aria-hidden className="size-5" strokeWidth={2} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-md font-semibold text-ink">{c.name}</span>
                        <span className="block truncate text-sm text-ink-2">{blurb}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 mb-2 flex items-center justify-between px-1">
              <h2 className="text-sm font-semibold text-ink-2">Talent Lockers</h2>
              <Link href="/talent" className="link inline-flex min-h-11 items-center gap-1 text-sm">
                Lihat semua {nav.talents.length} talent
                <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
              </Link>
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {nav.talents.map((t) => (
                <li key={t.slug}>
                  <Link href={`/talent/${t.slug}`} className="flex flex-col items-center gap-1.5 rounded-sm border border-specular bg-well px-1 pt-2.5 pb-2 active:bg-hover">
                    <Image src={t.portrait} alt="" width={52} height={56} sizes="52px" className="photo h-14 w-[52px] rounded-sm" />
                    <span className="w-full truncate text-center text-xs font-semibold text-ink">{t.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
