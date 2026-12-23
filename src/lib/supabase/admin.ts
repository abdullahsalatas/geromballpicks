import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { hasSupabaseServiceRole } from "./config";

/**
 * Service-role client: bypasses RLS, so it is strictly server-only (the `server-only` import makes
 * any client-bundle import a build error) and never carries a user session. One per process.
 */
const g = globalThis as unknown as { __gpSupabaseAdmin?: SupabaseClient };

export function supabaseAdminConfigured(): boolean {
  return hasSupabaseServiceRole(env());
}

export function createSupabaseAdminClient(): SupabaseClient {
  if (g.__gpSupabaseAdmin) return g.__gpSupabaseAdmin;
  const e = env();
  if (!e.NEXT_PUBLIC_SUPABASE_URL || !e.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase service role is not configured");
  }
  g.__gpSupabaseAdmin = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-client-info": "geromball-picks-server" } },
  });
  return g.__gpSupabaseAdmin;
}
