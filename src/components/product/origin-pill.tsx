import Image from "next/image";
import type { TalentRef } from "@/domains/catalog/view";

/** One quiet origin pill: "Ole's Pick" with a 16px avatar, or "Vouched by Indo" (CLAUDE.md §1.6). */
export function OriginPill({ talent }: { talent: TalentRef | null }) {
  if (!talent) return <span className="pill text-ink-2">Vouched by Indo</span>;
  return (
    <span className="pill py-[3px] pr-[9px] pl-1 text-ink">
      <Image src={talent.portrait} alt="" width={16} height={16} sizes="16px" className="size-4 rounded-full object-cover" />
      {talent.shortName}&apos;s Pick
    </span>
  );
}
