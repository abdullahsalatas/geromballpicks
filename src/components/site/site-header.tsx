"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { GMark } from "@/components/ui/g-mark";
import type { NavData, SearchEntry } from "@/domains/catalog/view";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";
import { activeSection } from "./nav-meta";
import { SearchDialog } from "./search-dialog";

const noop = () => () => {};
/** Shortcut hint is platform-specific, so it only renders after hydration (no mismatch). */
function useShortcutLabel(): string | null {
  return useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => null,
  );
}

export function SiteHeader({ searchIndex, nav }: { searchIndex: SearchEntry[]; nav: NavData }) {
  const pathname = usePathname();
  const section = activeSection(pathname);
  const [open, setOpen] = useState(false);
  const shortcut = useShortcutLabel();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className={cn(container, "relative z-40 grid h-16 grid-cols-[1fr_auto] items-center gap-3 md:h-[76px] md:grid-cols-[1fr_auto_1fr]")}>
      <Link href="/" className="flex min-h-11 items-center gap-2.5 justify-self-start text-lg font-bold tracking-tight" aria-label="GEROMBALL Picks, ke beranda">
        <GMark size={28} />
        <span>GEROMBALL Picks</span>
      </Link>

      <MainNav nav={nav} section={section} />

      <div className="flex items-center gap-2 justify-self-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          aria-label="Cari produk"
          className="btn btn-ghost btn-md size-11 gap-2 px-0 md:size-auto md:pr-2 md:pl-3.5"
        >
          <Search aria-hidden className="size-5 text-ink-2 md:size-4" strokeWidth={2} />
          <span className="max-md:hidden">Cari produk</span>
          {shortcut && (
            <kbd className="mono rounded-2xs border border-specular bg-well px-1.5 py-0.5 text-2xs font-semibold text-ink-2 max-md:hidden">{shortcut}</kbd>
          )}
        </button>
        <MobileNav nav={nav} section={section} />
      </div>

      <SearchDialog index={searchIndex} open={open} onClose={() => setOpen(false)} />
    </header>
  );
}
