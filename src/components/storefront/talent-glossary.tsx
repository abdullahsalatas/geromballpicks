import { ArrowRight } from "lucide-react";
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
    <section aria-labelledby="glossary-title" className="mb-group">
      <div className="mb-stack flex items-center justify-between gap-4">
        <h2 id="glossary-title" className="text-xl font-bold tracking-tight">
          Talent Glossary
        </h2>
        <Link href="/talent" className="link inline-flex min-h-11 shrink-0 items-center gap-1 text-sm">
          Lihat semua {talents.length} talent
          <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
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
