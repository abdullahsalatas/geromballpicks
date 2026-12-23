import { describe, expect, it } from "vitest";
import {
  adminPassword,
  decideSupabaseAdmin,
  parseEmailAllowlist,
  resolveAdminAuthMode,
  resolveStagingBackend,
  resolveStoreKind,
  safeAdminNext,
  type BackendEnv,
} from "./config";

const URL = "https://abcd.supabase.co";
const full: BackendEnv = { NEXT_PUBLIC_SUPABASE_URL: URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service" };

describe("persistence adapter selection", () => {
  it("uses Supabase only when URL + service role are both set", () => {
    expect(resolveStoreKind(full)).toBe("supabase");
    expect(resolveStagingBackend(full)).toBe("supabase");
    expect(resolveStoreKind({ NEXT_PUBLIC_SUPABASE_URL: URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" })).toBe("file");
    expect(resolveStoreKind({ SUPABASE_SERVICE_ROLE_KEY: "service" })).toBe("file");
    expect(resolveStagingBackend({ NEXT_PUBLIC_SUPABASE_URL: URL, SUPABASE_SERVICE_ROLE_KEY: "  " })).toBe("file");
  });

  it("prefers Supabase over DATABASE_URL, then Postgres, then files", () => {
    expect(resolveStoreKind({ ...full, DATABASE_URL: "postgres://x" })).toBe("supabase");
    expect(resolveStoreKind({ DATABASE_URL: "postgres://x" })).toBe("postgres");
    expect(resolveStoreKind({})).toBe("file");
  });

  it("staging stays on the local file without Supabase, or when forced (--local)", () => {
    expect(resolveStagingBackend({ DATABASE_URL: "postgres://x" })).toBe("file");
    expect(resolveStagingBackend(full, { forceLocal: true })).toBe("file");
  });
});

describe("admin auth mode (fail-closed)", () => {
  it("Supabase Auth wins and disables the password fallback", () => {
    expect(resolveAdminAuthMode({ ...full, ADMIN_TOKEN: "x".repeat(20) })).toBe("supabase");
  });

  it("password fallback only without Supabase Auth", () => {
    expect(resolveAdminAuthMode({ ADMIN_TOKEN: "x".repeat(20) })).toBe("password");
    expect(resolveAdminAuthMode({ ADMIN_PASSWORD: "y".repeat(20) })).toBe("password");
    expect(adminPassword({ ADMIN_TOKEN: "tok", ADMIN_PASSWORD: "pw" })).toBe("tok");
    // Service role alone is persistence, not auth.
    expect(resolveAdminAuthMode({ NEXT_PUBLIC_SUPABASE_URL: URL, SUPABASE_SERVICE_ROLE_KEY: "s", ADMIN_PASSWORD: "p".repeat(20) })).toBe("password");
  });

  it("disabled when nothing is configured, in production too", () => {
    expect(resolveAdminAuthMode({})).toBe("disabled");
    expect(resolveAdminAuthMode({ NODE_ENV: "production" })).toBe("disabled");
    expect(resolveAdminAuthMode({ NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: URL })).toBe("disabled");
  });
});

describe("email allowlist", () => {
  const allow = parseEmailAllowlist(" Editor@GeromBall.com, ops@geromball.com\nnot-an-email, ,");
  const confirmed = "2026-12-01T00:00:00Z";

  it("normalises case/whitespace and drops junk", () => {
    expect([...allow].sort()).toEqual(["editor@geromball.com", "ops@geromball.com"]);
    expect(parseEmailAllowlist(undefined).size).toBe(0);
  });

  it("admits only confirmed, allowlisted emails", () => {
    expect(decideSupabaseAdmin({ email: "EDITOR@geromball.com", email_confirmed_at: confirmed }, allow)).toEqual({ ok: true, editor: "editor@geromball.com" });
    expect(decideSupabaseAdmin({ email: "intruder@example.com", email_confirmed_at: confirmed }, allow)).toEqual({ ok: false, reason: "not_allowlisted" });
    expect(decideSupabaseAdmin({ email: "editor@geromball.com", email_confirmed_at: null }, allow)).toEqual({ ok: false, reason: "unconfirmed" });
    expect(decideSupabaseAdmin({ email: null, email_confirmed_at: confirmed }, allow)).toEqual({ ok: false, reason: "no_email" });
    expect(decideSupabaseAdmin(null, allow)).toEqual({ ok: false, reason: "no_user" });
  });

  it("an empty allowlist admits nobody", () => {
    expect(decideSupabaseAdmin({ email: "editor@geromball.com", email_confirmed_at: confirmed }, parseEmailAllowlist(""))).toEqual({ ok: false, reason: "not_allowlisted" });
  });
});

describe("post-login redirect", () => {
  it("only allows same-site /admin paths", () => {
    expect(safeAdminNext("/admin/intake")).toBe("/admin/intake");
    expect(safeAdminNext("/admin/queue?x=1")).toBe("/admin/queue?x=1");
    for (const bad of [null, "", "https://evil.example/admin/", "//evil.example/admin/x", "/\\evil.example", "/admin/login", "/", "/p/x", "/admin/..//evil"]) {
      expect(safeAdminNext(bad)).toMatch(/^\/admin\/(?!login)/);
    }
    expect(safeAdminNext("//evil.example/admin/x")).toBe("/admin/queue");
  });
});
