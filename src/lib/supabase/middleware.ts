import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_OPTIONS } from "./cookies";

// Refreshes the Supabase auth session and reports whether a user is signed in.
// Pure session sync — membership checks happen in guards + RLS, never here.
export async function updateSession(request: NextRequest): Promise<{
  response: NextResponse;
  signedIn: boolean;
}> {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: AUTH_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
          // Supabase ships these so auth-cookie responses are never cached
          // by a CDN/proxy (a cached session token would leak to the next
          // visitor). They must be applied to the response, not the cookies.
          for (const [name, value] of Object.entries(headers ?? {})) {
            supabaseResponse.headers.set(name, value);
          }
        },
      },
    }
  );

  // getClaims() verifies the JWT locally against the cached JWKS — no
  // network round trip on every request (getUser() hit the Auth server on
  // every single page load). The authoritative membership check still runs
  // server-side in lib/admin.ts via getUser() + the is_admin() RLS.
  const { data, error } = await supabase.auth.getClaims();
  const signedIn = !error && !!data?.claims?.sub;

  return { response: supabaseResponse, signedIn };
}
