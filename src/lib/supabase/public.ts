import { createClient } from '@supabase/supabase-js';

/**
 * Cookie-less client for public, cacheable reads. Using the cookie-bound server
 * client on public pages opts them into dynamic rendering, which prevents ISR
 * and makes every request pay for a full Supabase round trip.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}
