"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { NavData } from "@/domains/catalog/view";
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
        className="btn btn-ghost size-11 px-0 md:hidden"
      >
        <Menu aria-hidden className="size-[18px]" strokeWidth={2.2} />
      </button>

      <dialog
        ref={ref}
        aria-label="Menu"
        className="overlay drawer md:hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) close();
        }}
      >
        <div className="flex h-full flex-col overflow-hidden rounded-t-[24px] border-t border-specular bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-specular py-2 pr-3 pl-5">
            <span className="text-[15px] font-bold">Menu</span>
            <button
              type="button"
              onClick={close}
              aria-label="Tutup menu"
              className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-well text-ink-2"
            >
              <X aria-hidden className="size-4" strokeWidth={2.4} />
            </button>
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
                        "flex min-h-12 items-center justify-center rounded-[14px] text-[14.5px] font-semibold",
                        active ? "bg-accent text-accent-ink" : "border border-specular bg-well text-ink",
                      )}
                    >
                      {d.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <h2 className="mt-6 mb-2 px-1 text-[13px] font-semibold text-ink-2">Kategori</h2>
            <ul className="flex flex-col gap-1">
              {nav.categories.map((c) => {
                const { icon: Icon, blurb } = CATEGORY_NAV[c.slug];
                return (
                  <li key={c.slug}>
                    <Link href={`/c/${c.slug}`} className="flex min-h-14 items-center gap-3 rounded-[14px] p-2 active:bg-hover">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-specular bg-well text-accent-link">
                        <Icon aria-hidden className="size-[18px]" strokeWidth={2} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[14.5px] font-semibold text-ink">{c.name}</span>
                        <span className="block truncate text-[13px] text-ink-2">{blurb}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 mb-2 flex items-center justify-between px-1">
              <h2 className="text-[13px] font-semibold text-ink-2">Talent Lockers</h2>
              <Link href="/talent" className="link inline-flex min-h-11 items-center gap-1 text-[13px]">
                Lihat semua {nav.talents.length} talent
                <ArrowRight aria-hidden className="size-3.5" strokeWidth={2.4} />
              </Link>
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {nav.talents.map((t) => (
                <li key={t.slug}>
                  <Link href={`/talent/${t.slug}`} className="flex flex-col items-center gap-1.5 rounded-[14px] border border-specular bg-well px-1 pt-2.5 pb-2 active:bg-raised">
                    <Image src={t.portrait} alt="" width={52} height={56} sizes="52px" className="photo h-14 w-[52px] rounded-[12px]" />
                    <span className="w-full truncate text-center text-[12.5px] font-semibold text-ink">{t.name}</span>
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
