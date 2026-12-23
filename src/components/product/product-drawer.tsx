"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ProductView } from "@/domains/catalog/view";
import { track } from "@/lib/client/telemetry";
import type { BuyAttribution } from "./buy-link";
import { ProductDetail } from "./product-detail";

type Ctx = { open: (p: ProductView, attr?: BuyAttribution) => void };
const DrawerContext = createContext<Ctx | null>(null);

export function useProductDrawer(): Ctx | null {
  return useContext(DrawerContext);
}

/**
 * Product Detail Drawer: right panel on desktop, bottom sheet on mobile. Built on native
 * <dialog>.showModal() — focus trap, Esc to close, inert background and focus restore for free.
 * Motion: CSS @starting-style, 260ms in / 200ms out on --ease-drawer; reduced motion = fade.
 */
export function ProductDrawerProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<{ product: ProductView; attr?: BuyAttribution } | null>(null);

  const open = useCallback((product: ProductView, attr?: BuyAttribution) => {
    setState({ product, attr });
    track({ type: "detail_view", productSlug: product.slug, category: product.category, src: attr?.src });
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (state && d && !d.open) d.showModal();
  }, [state]);

  const close = () => ref.current?.close();
  const value = useMemo(() => ({ open }), [open]);

  return (
    <DrawerContext.Provider value={value}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="drawer-title"
        className="overlay drawer"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {state && (
          <div className="flex h-full flex-col overflow-hidden border-l border-specular bg-card max-md:rounded-t-[24px] max-md:border-t max-md:border-l-0">
            <div className="flex items-center justify-between gap-3 border-b border-specular px-5 py-3">
              <Link href={`/p/${state.product.slug}`} className="link inline-flex min-h-11 items-center text-[13px]">
                Buka halaman lengkap →
              </Link>
              <button
                type="button"
                onClick={close}
                aria-label="Tutup detail produk"
                className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-well text-ink-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
              >
                <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-10" id="drawer-title-wrap">
              <span id="drawer-title" className="sr-only">
                Detail {state.product.name}
              </span>
              <ProductDetail product={state.product} attr={state.attr} compact />
            </div>
          </div>
        )}
      </dialog>
    </DrawerContext.Provider>
  );
}
