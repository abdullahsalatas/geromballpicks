"use client";

import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className={cn(container, "pt-16 pb-10")}>
      <div role="alert" className="card mx-auto max-w-lg rounded-[24px] p-8 text-center">
        <h1 className="text-[28px] font-bold tracking-[-0.03em]">Ada yang error</h1>
        <p className="mt-2 text-[15px] text-ink-2">Halaman ini gagal dimuat. Coba muat ulang, biasanya langsung beres.</p>
        <button type="button" onClick={reset} className="btn btn-cta mt-6">
          Coba lagi
        </button>
      </div>
    </div>
  );
}
