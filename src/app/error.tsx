"use client";

import { container, pageTitle, pageTop } from "@/lib/layout";
import { cn } from "@/lib/utils";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className={cn(container, pageTop)}>
      <div role="alert" className="card mx-auto max-w-xl rounded-xl p-feature text-center md:p-feature-lg">
        <h1 className={pageTitle}>Ada yang error</h1>
        <p className="mt-2 text-base text-ink-2">Halaman ini gagal dimuat. Coba muat ulang, biasanya langsung beres.</p>
        <button type="button" onClick={reset} className="btn btn-cta btn-lg mt-6">
          Coba lagi
        </button>
      </div>
    </div>
  );
}
