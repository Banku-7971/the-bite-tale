import type { CookieOptions } from "@supabase/ssr";

// Shared cookie policy for every Supabase client in the app.
//
// `httpOnly` intentionally stays FALSE: the browser client (@supabase/ssr)
// has to read and refresh the session cookie for onAuthStateChange to work.
// The compensating control is the strict Content-Security-Policy in
// next.config.ts — no inline-script allowance for injected code and no
// third-party script origins, so an XSS has nowhere to exfiltrate to.
//
// Flip to `httpOnly: true` only after the browser client is removed in
// favour of server-only session handling.
export const AUTH_COOKIE_OPTIONS: CookieOptions = {
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
