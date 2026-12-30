import Link from "next/link";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export function SiteFooter() {
  return (
    <footer className={cn(container, "mt-page-end border-t border-specular py-10 text-sm text-ink-2")}>
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <p className="font-bold text-ink">GEROMBALL Picks</p>
          <p className="mt-2 leading-relaxed">
            Beberapa link di sini adalah link afiliasi. Kalau kamu beli lewat link itu, kami dapat komisi kecil tanpa biaya tambahan buat kamu. Ranking gak bisa dibeli.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-1">
          {[
            ["/", "Picks"],
            ["/talent", "Talent Lockers"],
            ["/c/wellness", "Wellness"],
            ["/c/sleeping", "Sleeping"],
            ["/c/fashion", "Fashion"],
            ["/c/electronics-gadgets", "Electronics & Gadgets"],
            ["/about", "Cara kami kurasi"],
            ["/about#faq", "FAQ"],
          ].map(([href, label]) => (
            <Link key={href} href={href!} className="inline-flex min-h-9 items-center pointer-coarse:min-h-11 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mt-8 text-ink-3">© 2026 GEROMBALL World</p>
    </footer>
  );
}
