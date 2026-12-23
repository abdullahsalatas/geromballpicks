import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { env } from "@/lib/env";

/** Client IP from the platform proxy headers (first hop). Never persisted raw. */
export function clientIp(req: NextRequest | Request): string {
  const h = req.headers;
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || h.get("x-real-ip") || h.get("cf-connecting-ip") || "0.0.0.0";
}

/** Network prefix used for privacy-safe hashing and subnet velocity caps (/24 IPv4, /48 IPv6). */
export function ipPrefix(ip: string): string {
  if (ip.includes(":")) return ip.split(":").slice(0, 3).join(":") + "::/48";
  const parts = ip.split(".");
  return parts.length === 4 ? `${parts.slice(0, 3).join(".")}.0/24` : ip;
}

export function json(data: unknown, init: ResponseInit = {}) {
  const res = NextResponse.json(data, init);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export function problem(status: number, message: string, extra: Record<string, string> = {}) {
  const res = json({ ok: false, error: message }, { status });
  for (const [k, v] of Object.entries(extra)) res.headers.set(k, v);
  return res;
}

const MAX_BODY_BYTES = 8 * 1024;

/** Parse + validate a small JSON body. Returns a typed value or a ready-to-send error response. */
export async function readJson<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: NextResponse }> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) return { ok: false, response: problem(415, "Format tidak didukung") };
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BODY_BYTES) return { ok: false, response: problem(413, "Data terlalu besar") };
  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return { ok: false, response: problem(413, "Data terlalu besar") };
    raw = JSON.parse(text);
  } catch {
    return { ok: false, response: problem(400, "Data tidak valid") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, response: problem(422, "Data belum lengkap atau tidak valid") };
  return { ok: true, data: parsed.data };
}

/** Same-origin check for state-changing requests (CSRF defence in depth). */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    const o = new URL(origin);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (host && o.host === host) return true;
    return o.origin === new URL(env().NEXT_PUBLIC_SITE_URL).origin;
  } catch {
    return false;
  }
}
