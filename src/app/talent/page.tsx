import type { Metadata } from "next";
import { TalentLockerFolder } from "@/components/storefront/talent-locker-folder";
import { getLockerSummary, getTalents } from "@/domains/catalog/repository";
import { container, pageTitle, pageTop } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Talent Lockers",
  description: `Isi locker ${getTalents().length} talent GEROMBALL: barang yang beneran mereka pake buat latihan, syuting, kerja dan tidur.`,
  alternates: { canonical: "/talent" },
};

export const revalidate = 300;

export default async function TalentIndexPage() {
  const talents = getTalents();
  const lockers = await Promise.all(talents.map((t) => getLockerSummary(t.slug)));
  return (
    <div className={cn(container, pageTop)}>
      <h1 className={pageTitle}>Talent Lockers</h1>
      <p className="mt-3 max-w-xl text-base text-ink-2">Barang yang beneran dipake talent GEROMBALL. Buka locker buat lihat kenapa mereka pake.</p>
      <ul className="mt-group grid gap-x-[18px] gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {talents.map((t, i) => (
          <li key={t.slug}>
            <TalentLockerFolder slug={t.slug} name={t.name} role={t.role} portrait={t.portrait} count={lockers[i]?.count ?? 0} photos={lockers[i]?.photos ?? []} featured={i === 0} />
          </li>
        ))}
      </ul>
    </div>
  );
}
