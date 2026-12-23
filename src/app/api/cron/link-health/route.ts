import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { getAllProducts } from "@/domains/catalog/repository";
import { checkRoute } from "@/domains/ops/link-health";
import { safeEqual } from "@/lib/crypto";
import { env } from "@/lib/env";
import { json, problem } from "@/lib/http";
import { log } from "@/lib/log";
import { store, type LinkHealthRecord } from "@/lib/store";
import { sendTelegramAlert } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(200),
  dry: z.enum(["0", "1"]).default("0"),
});

/**
 * Daily link-rot / stock-out / commission check. Auth: `Authorization: Bearer $CRON_SECRET`
 * (Vercel Cron sends this automatically). Inconclusive checks (bot walls, timeouts) never mark a
 * route unhealthy; conclusive failures are persisted so /go fails over, and Telegram is alerted.
 */
export async function GET(req: NextRequest) {
  const secret = env().CRON_SECRET;
  if (!secret) return problem(503, "Cron belum dikonfigurasi");
  const auth = req.headers.get("authorization") ?? "";
  if (!auth.startsWith("Bearer ") || !safeEqual(auth.slice(7), secret)) return problem(401, "Unauthorized");

  const q = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!q.success) return problem(422, "Parameter tidak valid");

  const jobs = (await getAllProducts())
    .flatMap((p) => p.routes.map((r) => ({ product: p, route: r })))
    .slice(0, q.data.limit);

  const results: (LinkHealthRecord & { conclusive: boolean })[] = [];
  const queue = [...jobs];
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const r = await checkRoute(job.route);
      results.push({ productSlug: job.product.slug, network: job.route.network, health: r.health, httpStatus: r.httpStatus, detail: r.detail, checkedAt: new Date().toISOString(), conclusive: r.conclusive });
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  const conclusive = results.filter((r) => r.conclusive).map(({ conclusive: _c, ...rest }) => rest);
  const degraded = conclusive.filter((r) => r.health !== "healthy");
  if (q.data.dry === "0") {
    await store().saveLinkHealth(conclusive);
    if (degraded.length) {
      revalidatePath("/", "layout");
      await sendTelegramAlert(
        `Link health: ${degraded.length} rute bermasalah\n` + degraded.slice(0, 20).map((d) => `- ${d.productSlug} (${d.network}): ${d.health}, ${d.detail}`).join("\n"),
      );
    }
  }
  log("info", "cron.link_health", { checked: results.length, conclusive: conclusive.length, degraded: degraded.length, dry: q.data.dry === "1" });
  return json({
    ok: true,
    checked: results.length,
    conclusive: conclusive.length,
    inconclusive: results.length - conclusive.length,
    degraded: degraded.map((d) => ({ product: d.productSlug, network: d.network, health: d.health, detail: d.detail })),
    dryRun: q.data.dry === "1",
  });
}
