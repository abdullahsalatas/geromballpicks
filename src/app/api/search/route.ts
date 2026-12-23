import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSearchIndex } from "@/domains/catalog/repository";
import { searchCatalog } from "@/domains/catalog/search";
import { problem } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";

const schema = z.object({ q: z.string().trim().min(1).max(80), limit: z.coerce.number().int().min(1).max(20).default(8) });

export async function GET(req: NextRequest) {
  const parsed = schema.safeParse({ q: req.nextUrl.searchParams.get("q") ?? "", limit: req.nextUrl.searchParams.get("limit") ?? undefined });
  if (!parsed.success) return problem(422, "Parameter q wajib diisi (1–80 karakter)");
  const id = requestIdentity(req);
  if (!rateLimit(`search:${id.sessionHash}`, 60, 60_000).ok) return problem(429, "Terlalu banyak pencarian");

  const hits = searchCatalog(await getSearchIndex(), parsed.data.q, parsed.data.limit).map(({ entry }) => ({
    slug: entry.slug,
    name: entry.name,
    brand: entry.brand,
    category: entry.category,
    priceIdr: entry.priceIdr,
    image: entry.image,
    url: `/p/${entry.slug}`,
  }));
  return NextResponse.json(
    { ok: true, query: parsed.data.q, count: hits.length, results: hits, requestUrl: hits.length === 0 ? "/api/requests" : undefined },
    { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
  );
}
