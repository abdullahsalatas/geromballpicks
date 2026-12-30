"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ProductView } from "@/domains/catalog/view";
import { track } from "@/lib/client/telemetry";
import { CloseButton } from "@/components/ui/close-button";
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
          <div className="flex h-full flex-col overflow-hidden border-l border-specular bg-card max-md:rounded-t-xl max-md:border-t max-md:border-l-0">
            <div className="flex items-center justify-between gap-3 border-b border-specular py-2 pr-3 pl-5">
              <Link href={`/p/${state.product.slug}`} className="link inline-flex min-h-11 items-center gap-1 text-sm">
                Buka halaman lengkap
                <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
              </Link>
              <CloseButton onClick={close} label="Tutup detail produk" />
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-card pt-card pb-10" id="drawer-title-wrap">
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
