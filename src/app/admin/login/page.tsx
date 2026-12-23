import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/login-form";
import { adminAuthMode, getAdminSession } from "@/lib/admin-auth";
import { container } from "@/lib/layout";
import { safeAdminNext } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Masuk Editor", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next: rawNext, error } = await searchParams;
  const next = safeAdminNext(rawNext);
  const mode = adminAuthMode();
  if (mode === "disabled") {
    return (
      <div className={cn(container, "pt-10")}>
        <div className="card mx-auto max-w-md rounded-[24px] p-6">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">Taste Gate Editor</h1>
          <p className="mt-2 text-[14px] text-ink-2">Halaman editor belum aktif di server ini. Lihat DEPLOY_SUPABASE.md untuk cara mengaktifkannya.</p>
        </div>
      </div>
    );
  }
  if ((await getAdminSession()).ok) redirect(next);
  return (
    <div className={container}>
      <AdminLoginForm mode={mode} next={next} initialError={error} />
    </div>
  );
}
