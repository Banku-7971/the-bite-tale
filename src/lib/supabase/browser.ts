import { createBrowserClient } from "@supabase/ssr";
import { AUTH_COOKIE_OPTIONS } from "./cookies";

let cached: ReturnType<typeof createBrowserClient> | null = null;

export function createBrowserSupabase() {
  if (!cached) {
    cached = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookieOptions: AUTH_COOKIE_OPTIONS }
    );
  }
  return cached;
}
