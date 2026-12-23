import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseAuth } from "@/lib/supabase/config";

/**
 * Refreshes the editor's Supabase session cookies before /admin pages and /api/admin handlers run
 * (Server Components cannot write cookies themselves). Not an authorization layer: every admin page
 * and route still calls getAdminSession() (getUser + ADMIN_EMAIL_ALLOWLIST). No-op without Supabase Auth.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon || !hasSupabaseAuth({ NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon })) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) {
          response.cookies.set(name, value, { ...options, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
        }
      },
    },
  });
  const { error } = await supabase.auth.getUser();
  if (error && error.status !== 400 && error.name !== "AuthSessionMissingError") {
    console.warn(JSON.stringify({ level: "warn", msg: "admin.proxy_refresh_failed", status: error.status ?? null }));
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
