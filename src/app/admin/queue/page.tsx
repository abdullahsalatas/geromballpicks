import type { Metadata } from "next";
import { QueueBoard } from "@/components/admin/queue-board";
import { getQueue } from "@/domains/taste-gate/service";
import { requireAdminPage } from "@/lib/admin-auth";
import { container } from "@/lib/layout";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Taste Gate Queue", robots: { index: false, follow: false } };

export default async function AdminQueuePage() {
  await requireAdminPage("/admin/queue");
  const items = await getQueue();
  return (
    <div className={cn(container, "pt-4")}>
      <QueueBoard items={items} />
    </div>
  );
}
