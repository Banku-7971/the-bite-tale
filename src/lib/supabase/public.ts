import { createClient } from "@supabase/supabase-js";

// Stateless client for public reads (menu, categories).
// Uses only the anon key — no cookies — so it works during prerendering.
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
