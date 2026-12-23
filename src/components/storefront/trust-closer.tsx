import Link from "next/link";

/** Beat 4 — compact trust closer: one plain human sentence + methodology/FAQ links. */
export function TrustCloser() {
  return (
    <section className="card-raised mt-2 flex flex-col items-start gap-4 rounded-[22px] px-5 py-5 md:flex-row md:items-center md:justify-between md:px-7 md:py-[22px]">
      <p className="text-[15px] font-semibold md:text-[16px]">
        <span className="md:hidden">Cara kami milih barang yang tayang</span>
        <span className="max-md:hidden">Semua rekomendasi di sini dicek dulu, biar yang tayang cuma barang yang beneran dipake.</span>
      </p>
      <div className="flex gap-2.5">
        <Link href="/about#faq" className="btn btn-ghost">
          FAQ ›
        </Link>
        <Link href="/about" className="btn btn-light max-md:hidden">
          Lihat Metodologi ›
        </Link>
      </div>
    </section>
  );
}
