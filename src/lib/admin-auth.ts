import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hmac, safeEqual } from "@/lib/crypto";
import { env } from "@/lib/env";
import { log } from "@/lib/log";
import { adminPassword, decideSupabaseAdmin, parseEmailAllowlist, resolveAdminAuthMode, type AdminAuthMode } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Editor gate for /admin/queue, /admin/intake, /api/admin/queue and /api/admin/intake.
 *
 *   "supabase" (NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY): @supabase/ssr cookie
 *      session (or `Authorization: Bearer <supabase access token>`), verified against Supabase Auth
 *      with getUser(), confirmed email required, then ADMIN_EMAIL_ALLOWLIST. Empty allowlist = nobody.
 *      The password fallback is OFF in this mode.
 *   "password" (no Supabase Auth, ADMIN_TOKEN / ADMIN_PASSWORD set): 8h HMAC-signed httpOnly cookie
 *      or `Authorization: Bearer <ADMIN_TOKEN>` (local dev, scripts).
 *   "disabled": nobody, in every environment.
 */
export const ADMIN_COOKIE = "gp_admin";
const SESSION_MS = 8 * 3600_000;

export type AdminSession = { ok: true; editor: string; mode: "supabase" | "password" } | { ok: false; mode: AdminAuthMode };

export function adminAuthMode(): AdminAuthMode {
  return resolveAdminAuthMode(env());
}

export function adminEnabled(): boolean {
  return adminAuthMode() !== "disabled";
}

export function adminAllowlist(): ReadonlySet<string> {
  const list = parseEmailAllowlist(env().ADMIN_EMAIL_ALLOWLIST);
  if (list.size === 0 && !warnedEmptyAllowlist) {
    warnedEmptyAllowlist = true;
    log("warn", "admin.allowlist_empty");
  }
  return list;
}
let warnedEmptyAllowlist = false;

/* ---------- Password mode ---------- */
function cookieSecret(): string | null {
  const e = env();
  const pw = adminPassword(e);
  if (!pw || resolveAdminAuthMode(e) !== "password") return null;
  return e.ADMIN_COOKIE_SECRET ?? hmac(pw, "gp-admin-cookie-v1");
}

export function checkAdminToken(candidate: string): boolean {
  const e = env();
  const pw = adminPassword(e);
  if (!pw || resolveAdminAuthMode(e) !== "password") return false;
  return safeEqual(hmac("cmp", candidate), hmac("cmp", pw));
}

export function issueAdminCookieValue(now = Date.now()): { value: string; maxAge: number } | null {
  const secret = cookieSecret();
  if (!secret) return null;
  const exp = now + SESSION_MS;
  return { value: `${exp}.${hmac(secret, `admin|${exp}`)}`, maxAge: SESSION_MS / 1000 };
}

export function verifyAdminCookieValue(value: string | undefined, now = Date.now()): boolean {
  const secret = cookieSecret();
  if (!secret || !value) return false;
  const [expRaw, sig] = value.split(".");
  const exp = Number(expRaw);
  if (!sig || !Number.isFinite(exp) || exp < now) return false;
  return safeEqual(sig, hmac(secret, `admin|${exp}`));
}

/* ---------- Session resolution ---------- */
function bearer(req?: Request): string | null {
  const auth = req?.headers.get("authorization");
  return auth?.startsWith("Bearer ") ? auth.slice(7).trim() || null : null;
}

async function supabaseSession(req?: Request): Promise<AdminSession> {
  const client = await createSupabaseServerClient();
  if (!client) return { ok: false, mode: "supabase" };
  const token = bearer(req);
  const { data, error } = token ? await client.auth.getUser(token) : await client.auth.getUser();
  if (error || !data.user) return { ok: false, mode: "supabase" };
  const decision = decideSupabaseAdmin(data.user, adminAllowlist());
  if (!decision.ok) {
    log("warn", "admin.denied", { reason: decision.reason });
    return { ok: false, mode: "supabase" };
  }
  return { ok: true, editor: decision.editor, mode: "supabase" };
}

/** For Server Components / Route Handlers: who is the authenticated editor, if anyone? */
export async function getAdminSession(req?: Request): Promise<AdminSession> {
  const mode = adminAuthMode();
  if (mode === "disabled") return { ok: false, mode };
  if (mode === "supabase") {
    try {
      return await supabaseSession(req);
    } catch (err) {
      log("error", "admin.supabase_auth_failed", { error: (err as Error).message });
      return { ok: false, mode };
    }
  }
  const token = bearer(req);
  if (token && checkAdminToken(token)) return { ok: true, editor: "editor", mode };
  const jar = await cookies();
  return verifyAdminCookieValue(jar.get(ADMIN_COOKIE)?.value) ? { ok: true, editor: "editor", mode } : { ok: false, mode };
}

export async function isAdminRequest(req?: Request): Promise<boolean> {
  return (await getAdminSession(req)).ok;
}

/** Admin pages: returns the editor or redirects to /admin/login?next=… */
export async function requireAdminPage(nextPath: string): Promise<{ editor: string; mode: "supabase" | "password" }> {
  const s = await getAdminSession();
  if (!s.ok) redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  return { editor: s.editor, mode: s.mode };
}
