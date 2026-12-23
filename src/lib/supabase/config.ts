/**
 * Pure backend/auth selection. No `server-only`, no env reads: callers pass the values in, so the
 * Next app, the ingest script and unit tests share one decision table.
 *
 *   Persistence:  URL + SERVICE_ROLE → "supabase"  |  DATABASE_URL → "postgres"  |  else "file"
 *   Admin auth:   URL + ANON_KEY     → "supabase"  |  ADMIN_TOKEN/ADMIN_PASSWORD → "password"  |  else "disabled"
 *
 * Fail-closed: Supabase Auth with an empty allowlist admits nobody; "disabled" admits nobody.
 */
export interface BackendEnv {
  NODE_ENV?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  DATABASE_URL?: string;
  ADMIN_TOKEN?: string;
  ADMIN_PASSWORD?: string;
}

export type StoreKind = "supabase" | "postgres" | "file";
export type StagingBackend = "supabase" | "file";
export type AdminAuthMode = "supabase" | "password" | "disabled";

const set = (v: string | undefined): v is string => typeof v === "string" && v.trim().length > 0;

export function hasSupabaseServiceRole(e: BackendEnv): boolean {
  return set(e.NEXT_PUBLIC_SUPABASE_URL) && set(e.SUPABASE_SERVICE_ROLE_KEY);
}

export function hasSupabaseAuth(e: BackendEnv): boolean {
  return set(e.NEXT_PUBLIC_SUPABASE_URL) && set(e.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function resolveStoreKind(e: BackendEnv): StoreKind {
  if (hasSupabaseServiceRole(e)) return "supabase";
  if (set(e.DATABASE_URL)) return "postgres";
  return "file";
}

export function resolveStagingBackend(e: BackendEnv, opts: { forceLocal?: boolean } = {}): StagingBackend {
  return !opts.forceLocal && hasSupabaseServiceRole(e) ? "supabase" : "file";
}

/** The editor password (ADMIN_TOKEN wins over its ADMIN_PASSWORD alias). */
export function adminPassword(e: BackendEnv): string | undefined {
  return set(e.ADMIN_TOKEN) ? e.ADMIN_TOKEN : set(e.ADMIN_PASSWORD) ? e.ADMIN_PASSWORD : undefined;
}

/**
 * Supabase Auth replaces the password entirely once configured (the password is never a backdoor
 * next to real auth). With neither configured, admin is disabled in every environment.
 */
export function resolveAdminAuthMode(e: BackendEnv): AdminAuthMode {
  if (hasSupabaseAuth(e)) return "supabase";
  if (adminPassword(e)) return "password";
  return "disabled";
}

export function parseEmailAllowlist(raw: string | undefined): ReadonlySet<string> {
  return new Set(
    (raw ?? "")
      .split(/[,\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)),
  );
}

export interface AuthUserLite {
  email?: string | null;
  email_confirmed_at?: string | null;
}

export type AdminDecision = { ok: true; editor: string } | { ok: false; reason: "no_user" | "no_email" | "unconfirmed" | "not_allowlisted" };

/** Gate for a Supabase-authenticated user. Unknown, unconfirmed or non-allowlisted = denied. */
export function decideSupabaseAdmin(user: AuthUserLite | null | undefined, allowlist: ReadonlySet<string>): AdminDecision {
  if (!user) return { ok: false, reason: "no_user" };
  const email = user.email?.trim().toLowerCase();
  if (!email) return { ok: false, reason: "no_email" };
  if (!user.email_confirmed_at) return { ok: false, reason: "unconfirmed" };
  if (!allowlist.has(email)) return { ok: false, reason: "not_allowlisted" };
  return { ok: true, editor: email };
}

/** Only same-site relative admin paths are valid post-login redirects (no open redirect). */
export function safeAdminNext(raw: string | null | undefined): string {
  const fallback = "/admin/queue";
  const ok = (p: string) => p.startsWith("/admin/") && !p.startsWith("/admin/login") && !p.startsWith("//") && !p.includes("\\");
  if (!raw || !ok(raw)) return fallback;
  try {
    // Re-check after URL normalisation: "/admin/..//evil" collapses to "//evil".
    const u = new URL(raw, "http://x");
    return u.origin === "http://x" && ok(u.pathname) ? `${u.pathname}${u.search}` : fallback;
  } catch {
    return fallback;
  }
}
