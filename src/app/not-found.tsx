import Link from "next/link";
import { container, pageTitle, pageTop } from "@/lib/layout";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className={cn(container, pageTop)}>
      <div className="card mx-auto max-w-xl rounded-xl p-feature text-center md:p-feature-lg">
        <h1 className={pageTitle}>Halaman gak ketemu</h1>
        <p className="mt-2 text-base text-ink-2">Mungkin barangnya sudah digantikan pilihan yang lebih layak. Cek ranking terbaru aja.</p>
        <Link href="/" className="btn btn-cta btn-lg mt-6">
          Lihat Ranking
        </Link>
      </div>
    </div>
  );
}
