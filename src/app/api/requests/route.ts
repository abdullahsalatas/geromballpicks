import type { NextRequest } from "next/server";
import { z } from "zod";
import { ulid } from "@/lib/crypto";
import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";
import { store } from "@/lib/store";

const schema = z.object({
  query: z.string().trim().min(2).max(120),
  note: z.string().trim().max(500).optional(),
  contact: z.string().trim().max(120).optional(),
  /** Honeypot: humans never fill this. */
  website: z.string().max(0).optional(),
});

/** Zero-result demand capture ("Belum ada? Request buat kita cek"). */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return problem(403, "Origin tidak diizinkan");
  const body = await readJson(req, schema);
  if (!body.ok) return body.response;
  const id = requestIdentity(req);
  const limit = rateLimit(`req:${id.sessionHash}`, 5, 10 * 60_000);
  if (!limit.ok) return problem(429, "Terlalu banyak request, coba lagi nanti", { "Retry-After": String(limit.retryAfterSec) });
  if (id.isBot) return json({ ok: true }, { status: 201 });

  try {
    await store().appendRequest({
      id: ulid(),
      query: body.data.query,
      note: body.data.note || undefined,
      contact: body.data.contact || undefined,
      sessionHash: id.sessionHash,
      at: new Date().toISOString(),
    });
  } catch (err) {
    log("error", "requests.persist_failed", { error: (err as Error).message });
    return problem(500, "Request gagal disimpan");
  }
  return json({ ok: true }, { status: 201 });
}
