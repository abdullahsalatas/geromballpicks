import type { NextRequest } from "next/server";
import { z } from "zod";
import { ADMIN_COOKIE, adminAllowlist, adminAuthMode, checkAdminToken, issueAdminCookieValue } from "@/lib/admin-auth";
import { env } from "@/lib/env";
import { isSameOrigin, json, problem, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { requestIdentity } from "@/lib/session";
import { decideSupabaseAdmin, safeAdminNext } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const email = z.string().trim().toLowerCase().max(320).pipe(z.email());
const schema = z.union([
  z.object({ token: z.string().min(1).max(256) }),
  z.object({ email, password: z.string().min(1).max(256) }),
  z.object({ email, magic: z.literal(true), next: z.string().max(200).optional() }),
]);

const WRONG = "Email atau password salah.";
const MAGIC_SENT = "Kalau email ini terdaftar sebagai editor, link masuk sudah dikirim. Cek inbox kamu.";

/**
 * POST: sign in.
 *   Supabase mode: { email, password } or { email, magic: true }. The allowlist is checked BEFORE
 *   calling Supabase, with the same answer either way, so the endpoint never reveals who is an editor
 *   and never mails non-editors. After sign-in the user is re-checked (confirmed email + allowlist).
 *   Password mode: { token } → 8h HMAC-signed httpOnly SameSite=Strict cookie.
 * DELETE: sign out of both (clears the Supabase session cookies and the password cookie).
 */
export async function POST(req: NextRequest) {
  const mode = adminAuthMode();
  if (mode === "disabled") return problem(404, "Tidak tersedia");
  if (!isSameOrigin(req)) return problem(403, "Origin tidak diizinkan");
  const id = requestIdentity(req);
  const limit = rateLimit(`admin-login:${id.prefix}`, 5, 15 * 60_000);
  if (!limit.ok) return problem(429, "Terlalu banyak percobaan", { "Retry-After": String(limit.retryAfterSec) });
  const body = await readJson(req, schema);
  if (!body.ok) return body.response;
  const data = body.data;

  if (mode === "password") {
    if (!("token" in data)) return problem(400, "Login editor di server ini pakai token");
    if (!checkAdminToken(data.token)) {
      log("warn", "admin.login_failed", { prefix: id.prefix });
      return problem(401, "Token salah");
    }
    const cookie = issueAdminCookieValue();
    if (!cookie) return problem(500, "Admin belum dikonfigurasi");
    log("info", "admin.login_ok", { mode });
    const res = json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, cookie.value, { httpOnly: true, secure: env().NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: cookie.maxAge });
    return res;
  }

  if ("token" in data) return problem(400, "Login editor di server ini pakai email");
  const client = await createSupabaseServerClient();
  if (!client) return problem(503, "Login belum dikonfigurasi");
  const allowed = adminAllowlist().has(data.email);

  if ("magic" in data) {
    if (allowed) {
      const callback = new URL("/api/admin/auth/callback", env().NEXT_PUBLIC_SITE_URL);
      callback.searchParams.set("next", safeAdminNext(data.next));
      const { error } = await client.auth.signInWithOtp({ email: data.email, options: { shouldCreateUser: false, emailRedirectTo: callback.toString() } });
      if (error) log("warn", "admin.magic_link_failed", { status: error.status ?? null });
    } else {
      log("warn", "admin.magic_link_not_allowlisted", { prefix: id.prefix });
    }
    return json({ ok: true, message: MAGIC_SENT });
  }

  if (!allowed) {
    log("warn", "admin.login_failed", { prefix: id.prefix, reason: "not_allowlisted" });
    return problem(401, WRONG);
  }
  const { data: auth, error } = await client.auth.signInWithPassword({ email: data.email, password: data.password });
  if (error || !auth.user) {
    log("warn", "admin.login_failed", { prefix: id.prefix, reason: "credentials" });
    return problem(401, WRONG);
  }
  const decision = decideSupabaseAdmin(auth.user, adminAllowlist());
  if (!decision.ok) {
    await client.auth.signOut({ scope: "local" });
    log("warn", "admin.login_denied", { reason: decision.reason });
    return problem(403, decision.reason === "unconfirmed" ? "Email belum dikonfirmasi." : "Akun ini tidak punya akses editor.");
  }
  log("info", "admin.login_ok", { mode });
  return json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req)) return problem(403, "Origin tidak diizinkan");
  if (adminAuthMode() === "supabase") {
    const client = await createSupabaseServerClient();
    const result = await client?.auth.signOut({ scope: "local" });
    if (result?.error) log("warn", "admin.sign_out_failed", { status: result.error.status ?? null });
  }
  const res = json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  // Belt and braces: expire every Supabase session cookie even if the signOut call failed.
  for (const c of req.cookies.getAll()) if (c.name.startsWith("sb-")) res.cookies.set(c.name, "", { path: "/", maxAge: 0 });
  return res;
}
