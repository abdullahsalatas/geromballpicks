import type { NextRequest } from "next/server";
import { z } from "zod";
import { recordUpvote } from "@/domains/upvotes/service";
import { ENGAGED_COOKIE, isEngaged } from "@/lib/engagement";
import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";

const schema = z.object({
  productSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(96),
  deviceId: z.string().min(8).max(64).regex(/^[A-Za-z0-9-]+$/),
  turnstileToken: z.string().max(2048).optional(),
});

/** Zero-login upvote. Always answers 200 for valid input — quarantine is silent (ARCHITECTURE §8.2). */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return problem(403, "Origin tidak diizinkan");
  const body = await readJson(req, schema);
  if (!body.ok) return body.response;

  const id = requestIdentity(req);
  const limit = rateLimit(`up:${id.sessionHash}`, 30, 60_000);
  if (!limit.ok) return json({ ok: true }); // shadow: don't tell scripts they hit a limit
  if (id.isBot) return json({ ok: true });

  try {
    const res = await recordUpvote({
      productSlug: body.data.productSlug,
      deviceId: body.data.deviceId,
      ipPrefix: id.prefix,
      remoteIp: id.ip,
      engaged: isEngaged(req.cookies.get(ENGAGED_COOKIE)?.value),
      turnstileToken: body.data.turnstileToken,
    });
    if (!res.known) return problem(404, "Produk tidak ditemukan");
  } catch (err) {
    log("error", "upvote.failed", { error: (err as Error).message });
    return problem(500, "Upvote gagal disimpan");
  }
  return json({ ok: true });
}
