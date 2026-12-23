import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { IntakeForm } from "@/components/admin/intake-form";
import { getTalents } from "@/domains/catalog/repository";
import { requireAdminPage } from "@/lib/admin-auth";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Intake Talent Pick", robots: { index: false, follow: false } };

export default async function AdminIntakePage() {
  await requireAdminPage("/admin/intake");
  const talents = getTalents().map((t) => ({ slug: t.slug, name: t.name, shortName: t.shortName }));
  return (
    <div className={cn(container, "flex flex-col gap-5 pt-4 pb-16")}>
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em]">Intake Talent Pick</h1>
          <p className="mt-1 max-w-xl text-[14px] text-ink-2">Catat barang yang dipakai talent saat shooting. Masuk antrean review dulu, editor yang approve.</p>
        </div>
        <AdminNav current="intake" />
      </header>
      <IntakeForm talents={talents} />
    </div>
  );
}
