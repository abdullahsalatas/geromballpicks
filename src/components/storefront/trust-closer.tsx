import { ArrowRight } from "lucide-react";
import Link from "next/link";

/** Beat 4 — compact trust closer: one plain human sentence + methodology/FAQ links. */
export function TrustCloser() {
  return (
    <section className="closer">
      <p className="text-base font-semibold md:text-lg">
        <span className="md:hidden">Cara kami milih barang yang tayang</span>
        <span className="max-md:hidden">Semua rekomendasi di sini dicek dulu, biar yang tayang cuma barang yang beneran dipake.</span>
      </p>
      <div className="flex gap-2.5">
        <Link href="/about#faq" className="btn btn-ghost btn-md">
          FAQ
          <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
        </Link>
        <Link href="/about" className="btn btn-light btn-md max-md:hidden">
          Lihat metodologi
          <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
        </Link>
      </div>
    </section>
  );
}
