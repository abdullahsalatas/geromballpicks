import Link from "next/link";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className={cn(container, "pt-16 pb-10")}>
      <div className="card mx-auto max-w-lg rounded-[24px] p-8 text-center">
        <h1 className="text-[28px] font-bold tracking-[-0.03em]">Halaman gak ketemu</h1>
        <p className="mt-2 text-[15px] text-ink-2">Mungkin barangnya sudah digantikan pilihan yang lebih layak. Cek ranking terbaru aja.</p>
        <Link href="/" className="btn btn-cta mt-6">
          Lihat Ranking
        </Link>
      </div>
    </div>
  );
}
