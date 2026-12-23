import { after, NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { optimizeRoutes, type RouteQuote } from "@/domains/affiliate/optimizer";
import { buildDestination } from "@/domains/affiliate/redirect";
import { getHealthOverrides, getLiveProductBySlug } from "@/domains/catalog/repository";
import { NETWORKS } from "@/domains/catalog/types";
import { parseAttribution, prefersTikTok, refererHost } from "@/domains/telemetry/attribution";
import { ulid } from "@/lib/crypto";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

const slugSchema = z.string().min(2).max(96).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const viaSchema = z.enum(NETWORKS).optional().catch(undefined);

const NO_STORE = { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow" };

function notFound() {
  return new NextResponse("Produk tidak ditemukan.", { status: 404, headers: { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" } });
}

/**
 * Affiliate redirect. The destination is never read from the request: the slug is resolved from the
 * catalog, the route is chosen by the optimizer (with link-health failover) and the final URL must
 * pass the host allowlist inside buildDestination — so there is no open redirect.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await params;
  const slug = slugSchema.safeParse(rawSlug);
  if (!slug.success) return notFound();
  // Live catalog: unpublished/displaced items 404, newly approved items redirect immediately.
  const product = await getLiveProductBySlug(slug.data);
  if (!product) return notFound();

  const id = requestIdentity(req);
  const limit = rateLimit(`go:${id.sessionHash}`, 60, 60_000);
  if (!limit.ok) {
    return new NextResponse("Terlalu banyak permintaan. Coba lagi sebentar.", {
      status: 429,
      headers: { ...NO_STORE, "Retry-After": String(limit.retryAfterSec) },
    });
  }

  const sp = req.nextUrl.searchParams;
  const attr = parseAttribution(sp);
  const via = viaSchema.parse(sp.get("via") ?? undefined);
  const referer = req.headers.get("referer");

  const health = (await getHealthOverrides()).get(product.slug);
  const opt = optimizeRoutes(product.priceIdr, product.routes, health);
  const healthy = opt.quotes.filter((qt) => qt.route.health === "healthy");

  // Preference order: explicit ?via (only among this product's own healthy routes) → TikTok for
  // clip/TikTok traffic → optimizer primary → remaining healthy routes (failover).
  const ordered: RouteQuote[] = [];
  const push = (qt: RouteQuote | undefined | null) => qt && !ordered.includes(qt) && ordered.push(qt);
  if (via) push(healthy.find((qt) => qt.route.network === via));
  if (prefersTikTok(attr, referer ?? undefined)) push(healthy.find((qt) => qt.route.network === "tiktok_shop"));
  push(opt.primary);
  healthy.forEach(push);

  const clickId = ulid();
  for (const qt of ordered) {
    let dest: URL;
    try {
      dest = buildDestination(qt.route, { clickId, ...attr });
    } catch (err) {
      log("error", "go.destination_rejected", { product: product.slug, network: qt.route.network, error: (err as Error).message });
      continue;
    }
    after(async () => {
      try {
        await store().appendClick({
          clickId,
          productSlug: product.slug,
          network: qt.route.network,
          ref: attr.ref,
          src: attr.src,
          cat: attr.cat ?? product.category,
          clip: attr.clip,
          sessionHash: id.sessionHash,
          isBot: id.isBot,
          refererHost: refererHost(referer),
          at: new Date().toISOString(),
        });
      } catch (err) {
        log("error", "go.click_log_failed", { product: product.slug, error: (err as Error).message });
      }
    });
    const res = NextResponse.redirect(dest, 302);
    for (const [k, v] of Object.entries(NO_STORE)) res.headers.set(k, v);
    res.headers.set("X-Click-Id", clickId);
    return res;
  }

  // No healthy, allowlisted route: send the shopper to the product page instead of a dead link.
  log("warn", "go.no_healthy_route", { product: product.slug });
  const fallback = NextResponse.redirect(new URL(`/p/${product.slug}`, req.nextUrl.origin), 302);
  for (const [k, v] of Object.entries(NO_STORE)) fallback.headers.set(k, v);
  return fallback;
}
