import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { getLiveProductBySlug } from "@/domains/catalog/repository";
import { NETWORKS } from "@/domains/catalog/types";
import { ulid } from "@/lib/crypto";
import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";
import { store, REPORT_KINDS } from "@/lib/store";
import { sendTelegramAlert } from "@/lib/telegram";

const schema = z.object({
  productSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(96),
  kind: z.enum(REPORT_KINDS),
  network: z.enum(NETWORKS).optional(),
  note: z.string().trim().max(300).optional(),
});

/** 1-tap "Link rusak / harga beda?" report. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return problem(403, "Origin tidak diizinkan");
  const body = await readJson(req, schema);
  if (!body.ok) return body.response;
  const product = await getLiveProductBySlug(body.data.productSlug);
  if (!product) return problem(404, "Produk tidak ditemukan");

  const id = requestIdentity(req);
  const limit = rateLimit(`report:${id.sessionHash}`, 5, 10 * 60_000);
  if (!limit.ok) return problem(429, "Terlalu banyak laporan, coba lagi nanti", { "Retry-After": String(limit.retryAfterSec) });
  if (id.isBot) return json({ ok: true }, { status: 201 });

  const report = {
    id: ulid(),
    productSlug: product.slug,
    kind: body.data.kind,
    network: body.data.network,
    note: body.data.note || undefined,
    sessionHash: id.sessionHash,
    at: new Date().toISOString(),
  };
  try {
    await store().appendReport(report);
  } catch (err) {
    log("error", "reports.persist_failed", { error: (err as Error).message });
    return problem(500, "Laporan gagal disimpan");
  }
  after(() => sendTelegramAlert(`Laporan pembeli: ${report.kind} di ${product.name}${report.note ? `\nCatatan: ${report.note}` : ""}`));
  return json({ ok: true }, { status: 201 });
}
