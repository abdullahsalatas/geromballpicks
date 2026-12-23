"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser client (public anon key only). The admin login runs server-side through
 * /api/admin/session, so V1 does not need this on any page; it exists for future client features
 * that read RLS-public catalog rows. Never import the service-role client from client code.
 */
let client: SupabaseClient | null | undefined;

export function createSupabaseBrowserClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && anon ? createBrowserClient(url, anon) : null;
  return client;
}
