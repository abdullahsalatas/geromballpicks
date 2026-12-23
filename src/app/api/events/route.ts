import type { NextRequest } from "next/server";
import { z } from "zod";
import { ENGAGED_COOKIE, issueEngagedCookie } from "@/lib/engagement";
import { json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";
import { store, EVENT_TYPES } from "@/lib/store";

const token = z.string().max(80).regex(/^[a-z0-9:_-]+$/i);
const schema = z.object({
  events: z
    .array(
      z.object({
        type: z.enum(EVENT_TYPES),
        productSlug: token.optional(),
        talent: token.optional(),
        category: token.optional(),
        src: token.optional(),
      }),
    )
    .min(1)
    .max(50),
});

/** Batched card impressions / detail views / filter changes. Bot-flagged, privacy-safe. */
export async function POST(req: NextRequest) {
  const body = await readJson(req, schema);
  if (!body.ok) return body.response;
  const id = requestIdentity(req);
  if (!rateLimit(`ev:${id.sessionHash}`, 120, 60_000).ok) return problem(429, "Terlalu banyak event");

  const at = new Date().toISOString();
  try {
    await store().appendEvents(body.data.events.map((e) => ({ ...e, sessionHash: id.sessionHash, isBot: id.isBot, at })));
  } catch (err) {
    log("error", "events.persist_failed", { error: (err as Error).message });
  }

  const res = json({ ok: true, accepted: body.data.events.length });
  if (!id.isBot && body.data.events.some((e) => e.type === "detail_view" || e.type === "filter_change")) {
    const c = issueEngagedCookie();
    res.cookies.set(ENGAGED_COOKIE, c.value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: c.maxAge, path: "/" });
  }
  return res;
}
