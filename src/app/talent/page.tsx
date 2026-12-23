import type { Metadata } from "next";
import { TalentLockerFolder } from "@/components/storefront/talent-locker-folder";
import { getLockerSummary, getTalents } from "@/domains/catalog/repository";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Talent Lockers",
  description: "Isi locker 9 talent GEROMBALL: barang yang beneran mereka pake buat latihan, syuting, kerja dan tidur.",
  alternates: { canonical: "/talent" },
};

export const revalidate = 300;

export default async function TalentIndexPage() {
  const talents = getTalents();
  const lockers = await Promise.all(talents.map((t) => getLockerSummary(t.slug)));
  return (
    <div className={cn(container, "pt-6")}>
      <h1 className="text-[32px] leading-tight font-bold tracking-[-0.03em] md:text-[48px]">Talent Lockers</h1>
      <p className="mt-2 max-w-xl text-[15px] text-ink-2">Barang yang beneran dipake talent GEROMBALL. Buka locker buat lihat kenapa mereka pake.</p>
      <ul className="mt-8 grid gap-x-[18px] gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {talents.map((t, i) => (
          <li key={t.slug}>
            <TalentLockerFolder slug={t.slug} name={t.name} role={t.role} portrait={t.portrait} count={lockers[i]?.count ?? 0} photos={lockers[i]?.photos ?? []} featured={i === 0} />
          </li>
        ))}
      </ul>
    </div>
  );
}
