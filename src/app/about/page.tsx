import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/faq";
import { JsonLd } from "@/components/seo/json-ld";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Cara kami kurasi: tanpa buzzer, tanpa endorse terselubung",
  description: "Metodologi GEROMBALL Picks: 4 tahap saring buzzer, cek keluhan nyesel, dan taste gate editor sebelum barang tayang.",
  alternates: { canonical: "/about" },
};

const FAQ = [
  {
    id: "bayar",
    question: "Brand bisa bayar biar masuk ranking?",
    answer: "Gak bisa. Ranking dihitung dari pemakaian talent, rekomendasi warganet yang lolos saringan, dan upvote pembaca. Kalau suatu saat ada slot sponsor, labelnya jelas dan terpisah dari ranking.",
  },
  {
    id: "komisi",
    question: "Kalian dapat uang dari mana?",
    answer: "Dari komisi afiliasi waktu kamu beli lewat tombol Beli, plus penjualan Pitch Boy. Harga buat kamu tetap sama, gak ada biaya tambahan.",
  },
  {
    id: "upvote",
    question: "Upvote saya beneran dihitung?",
    answer: "Dihitung, tanpa perlu login. Sistem kami otomatis menyaring vote borongan dari bot atau satu jaringan yang sama, jadi suara pembaca asli yang paling berpengaruh.",
  },
  {
    id: "turun",
    question: "Kalau barangnya udah gak dipake talent?",
    answer: "Kami turunkan. Locker talent di-update rutin, dan barang bisa digantikan kalau ada pilihan yang lebih layak di kategori yang sama.",
  },
  {
    id: "request",
    question: "Bisa request barang buat dicek?",
    answer: "Bisa. Cari dulu di kolom Cari produk. Kalau belum ada, tinggal tap Request buat kita cek, nanti tim kami telusuri dulu.",
  },
  {
    id: "salah",
    question: "Harga atau link-nya beda, gimana?",
    answer: "Tap Link rusak / harga beda? di halaman produk. Link juga kami cek otomatis tiap hari dan dialihkan ke toko lain kalau stoknya habis.",
  },
];

function ReceiptTile() {
  return (
    <div className="card col-span-full flex flex-col gap-6 rounded-[24px] p-6 md:col-span-2 md:p-8">
      <div>
        <p className="text-[13px] font-semibold text-accent-link">Tahap 1, saring buzzer</p>
        <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] md:text-[26px]">Komentar jualan langsung dikarantina.</h2>
        <p className="mt-2 max-w-lg text-[15px] text-ink-2">Shortlink afiliasi, ajakan cek keranjang kuning, dan kode promo gak pernah ikut dihitung.</p>
      </div>
      {/* Faux-UI receipt (stageshow): real words only on the rejected comment and the verdict. */}
      <div aria-hidden className="rounded-[18px] border border-specular bg-well p-4 md:p-5">
        <div className="flex items-start gap-3">
          <span className="size-9 shrink-0 rounded-full bg-[var(--folder-card-edge)]" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-24 rounded-full bg-[var(--border-strong)]" />
              <span className="h-2.5 w-12 rounded-full bg-[var(--border-specular)]" />
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-ink line-through decoration-[var(--accent-quarantine)] decoration-2">
              Ya ampun ini bagus banget wajib punya!! cek keranjang kuning ya bestie
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-specular pt-3">
          <span className="h-2 w-28 rounded-full bg-[var(--border-specular)]" />
          <span className="rounded-full bg-[var(--accent-quarantine-soft)] px-3 py-1 text-[12.5px] font-bold text-quarantine">Dikarantina: frasa buzzer</span>
        </div>
      </div>
      <p className="sr-only">Contoh: komentar berisi ajakan cek keranjang kuning ditandai dikarantina karena frasa buzzer.</p>
    </div>
  );
}

function StatTile({ value, unit, lead, label, className }: { value: string; unit: string; lead: string; label: string; className?: string }) {
  return (
    <div className={cn("card flex flex-col justify-between gap-6 rounded-[24px] p-6 md:p-8", className)}>
      <p className="text-[13px] font-semibold text-accent-link">{label}</p>
      <div>
        <p className="mono text-[56px] leading-none font-bold tracking-[-0.04em] whitespace-nowrap md:text-[64px]">
          {value}
          <span className="ml-2 text-[22px] tracking-normal text-ink-2">{unit}</span>
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{lead}</p>
      </div>
    </div>
  );
}

function ClusterTile() {
  const rows = ["collagen drink ini bagus banget wajib punya", "collagen drink ini bagus bgt wajib punya", "collagen drink ini bagus banget, wajib punya!"];
  return (
    <div className="card flex flex-col gap-5 rounded-[24px] p-6 md:p-8">
      <div>
        <p className="text-[13px] font-semibold text-accent-link">Tahap 2, pola copy-paste</p>
        <h2 className="mt-1 text-[20px] font-bold tracking-[-0.02em]">Kalimat kembar dari akun berbeda ketahuan.</h2>
      </div>
      <ul aria-hidden className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <li key={r} className="flex items-center gap-2.5 rounded-[12px] bg-well px-3 py-2.5">
            <span className="mono shrink-0 text-[12px] text-ink-3">20:0{i * 3 + 1}</span>
            <span className="truncate text-[13px] text-ink-2">{r}</span>
          </li>
        ))}
      </ul>
      <p className="text-[14px] text-ink-2">Lonjakan puluhan komentar dalam hitungan menit juga ditahan.</p>
    </div>
  );
}

function StatementTile() {
  return (
    <div className="flex flex-col justify-between gap-6 rounded-[24px] p-6 text-accent-ink shadow-[var(--shadow-accent)] [background:var(--budget-gradient)] md:p-8">
      <p className="text-[13px] font-bold">Tahap 3 dan 4</p>
      <p className="text-[24px] leading-tight font-bold tracking-[-0.02em] md:text-[28px]">Minimal 3 akun independen, dari 2 platform berbeda, lalu dicek manual oleh editor.</p>
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className={cn(container, "pt-6 md:pt-12")}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
        }}
      />
      <header className="max-w-3xl">
        <h1 className="text-[34px] leading-[1.05] font-bold tracking-[-0.04em] md:text-[60px]">Tanpa buzzer, tanpa endorse terselubung.</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-ink-2 md:text-[18px]">
          Scraper kami cuma radar. Gak ada barang yang tayang otomatis. Semua lewat 4 tahap saringan dan keputusan editor manusia.
        </p>
      </header>

      <section aria-label="Tahap saringan" className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
        <ReceiptTile />
        <StatTile label="Sebaran waktu" value="30" unit="hari" lead="Rekomendasi harus muncul konsisten minimal sebulan. Hype 48 jam gak lolos." />
        <ClusterTile />
        <StatementTile />
        <StatTile label="Cek nyesel dan zonk" value="35" unit="%" lead="Kami cari juga keluhan nyesel, rusak, dan overrated. Lewat dari batas ini, barang ditahan." />
      </section>

      <section aria-labelledby="ranking" className="mt-16 grid gap-8 md:grid-cols-[1fr_1fr] md:gap-12">
        <div>
          <h2 id="ranking" className="text-[26px] font-bold tracking-[-0.02em] md:text-[32px]">
            Gimana ranking #1, #2, #3 ditentukan
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            Sekitar 60% bobot datang dari kepercayaan dasar: talent GEROMBALL yang beneran pakai, ditambah rekomendasi warganet yang lolos saringan. Sekitar 40% dari upvote pembaca, dihitung dengan metode statistik yang
            gak bisa didongkrak vote borongan.
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            Tiap kategori dibatasi 8 sampai 12 barang, sekitar dua pertiga pilihan talent dan sepertiga pilihan warganet. Barang baru harus menggantikan yang lama kalau kategori sudah penuh.
          </p>
        </div>
        <table className="card h-fit w-full overflow-hidden rounded-[20px] text-left text-[14px]">
          <caption className="sr-only">Transparansi</caption>
          <tbody>
            {[
              ["Biaya tambahan buat pembeli", "Rp0"],
              ["Ranking bisa dibeli brand", "Tidak"],
              ["Slot sponsor", "Selalu diberi label"],
              ["Link dicek otomatis", "Setiap hari"],
            ].map(([k, v]) => (
              <tr key={k} className="border-b border-specular last:border-0">
                <th scope="row" className="px-5 py-4 font-medium text-ink-2">
                  {k}
                </th>
                <td className="mono px-5 py-4 text-right font-bold">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="mt-16 scroll-mt-24">
        <h2 id="faq-title" className="text-[26px] font-bold tracking-[-0.02em] md:text-[32px]">
          Yang sering ditanyain
        </h2>
        <Faq items={FAQ} className="mt-6" />
        <p className="mt-10 text-[15px] text-ink-2">
          Masih ada pertanyaan? Lihat <Link href="/" className="link">ranking terbaru</Link> atau cari barang lewat tombol Cari produk.
        </p>
      </section>
    </div>
  );
}
