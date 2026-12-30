import Link from "next/link";
import { cn } from "@/lib/utils";
import { SignOutButton } from "./sign-out-button";

const LINKS = [
  { href: "/admin/queue", key: "queue", label: "Antrean" },
  { href: "/admin/intake", key: "intake", label: "Intake Talent" },
] as const;

/** Editor header controls: segmented switch between the taste-gate queue and Talent intake, plus sign out. */
export function AdminNav({ current }: { current: (typeof LINKS)[number]["key"] }) {
  return (
    <div className="flex items-center gap-2 self-start md:self-auto">
      <nav aria-label="Menu editor" className="inline-flex rounded-full border border-specular bg-card p-1">
        {LINKS.map((l) => (
          <Link
            key={l.key}
            href={l.href}
            aria-current={l.key === current ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center rounded-full px-4 text-[13.5px] font-semibold",
              l.key === current ? "bg-accent-bright text-accent-ink" : "text-ink-2 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink",
            )}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <SignOutButton />
    </div>
  );
}
