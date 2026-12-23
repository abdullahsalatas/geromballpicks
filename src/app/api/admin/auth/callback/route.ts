import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { adminAllowlist, adminAuthMode } from "@/lib/admin-auth";
import { log } from "@/lib/log";
import { decideSupabaseAdmin, safeAdminNext } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OTP_TYPES = new Set<EmailOtpType>(["email", "magiclink"]);

/**
 * Magic-link landing. Supports the default PKCE `?code=` link and the `?token_hash=&type=email`
 * template. The session is only kept when the user passes the same confirmed-email + allowlist
 * check as every admin request; otherwise it is signed out immediately.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = safeAdminNext(url.searchParams.get("next"));
  const fail = (reason: string) => {
    log("warn", "admin.callback_failed", { reason });
    return NextResponse.redirect(new URL(`/admin/login?error=${reason === "denied" ? "akses" : "link"}`, url.origin), { status: 303 });
  };
  if (adminAuthMode() !== "supabase") return fail("disabled");
  const client = await createSupabaseServerClient();
  if (!client) return fail("disabled");

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const result = code
    ? await client.auth.exchangeCodeForSession(code)
    : tokenHash && type && OTP_TYPES.has(type)
      ? await client.auth.verifyOtp({ token_hash: tokenHash, type })
      : null;
  if (!result || result.error || !result.data.user) return fail("invalid");

  const decision = decideSupabaseAdmin(result.data.user, adminAllowlist());
  if (!decision.ok) {
    await client.auth.signOut({ scope: "local" });
    return fail("denied");
  }
  log("info", "admin.login_ok", { mode: "supabase", via: "magic_link" });
  const res = NextResponse.redirect(new URL(next, url.origin), { status: 303 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
