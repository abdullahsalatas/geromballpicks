import Link from "next/link";
import { TalentLockerFolder } from "./talent-locker-folder";

export interface GlossaryTalent {
  slug: string;
  name: string;
  role: string;
  portrait: string;
  count: number;
  photos: string[];
}

/** Beat 2 — Talent Glossary: Liquid Glass folders only (no budget slider here, CLAUDE.md §1.7). */
export function TalentGlossary({ talents }: { talents: GlossaryTalent[] }) {
  return (
    <section aria-labelledby="glossary-title" className="mb-[30px]">
      <div className="mb-3.5 flex items-baseline justify-between gap-4">
        <h2 id="glossary-title" className="text-[20px] font-bold tracking-[-0.02em]">
          Talent Glossary<span className="max-md:hidden">.</span>
          <span className="ml-2 hidden text-[15px] font-medium text-ink-2 md:inline">Hover folder buat intip isi locker mereka, klik buat buka.</span>
        </h2>
        <Link href="/talent" className="link shrink-0 text-[13px]">
          <span className="md:hidden">Semua 9 →</span>
          <span className="max-md:hidden">Lihat semua {talents.length} Talent ›</span>
        </Link>
      </div>
      <ul className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-4 md:gap-[18px] md:overflow-visible md:px-0 md:[&>li:nth-child(n+5)]:hidden">
        {talents.map((t, i) => (
          <li key={t.slug} className="w-[272px] shrink-0 snap-start md:w-auto">
            <TalentLockerFolder {...t} featured={i === 0} />
          </li>
        ))}
      </ul>
    </section>
  );
}
