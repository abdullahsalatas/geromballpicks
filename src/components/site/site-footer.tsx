import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-16 w-full max-w-[1440px] border-t border-specular px-5 py-10 text-[13px] text-ink-2 md:px-10 xl:px-[100px]">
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
            <Link key={href} href={href!} className="inline-flex min-h-9 items-center [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mt-8 text-ink-3">© 2026 GEROMBALL World</p>
    </footer>
  );
}
