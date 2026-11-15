import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/safe-redirect";

const NEXT_COOKIE = "tbt_next";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const stored = request.cookies.get(NEXT_COOKIE)?.value;
  const next = safeNextPath(stored ? decodeURIComponent(stored) : null, "/orders");

  const toLogin = (reason: string) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", reason);
    const res = NextResponse.redirect(url);
    res.cookies.delete(NEXT_COOKIE);
    return res;
  };

  if (!code) {
    const denied = searchParams.get("error");
    return toLogin(denied ? "google_denied" : "missing_code");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return toLogin("google_failed");

  const res = NextResponse.redirect(`${origin}${next}`);
  res.cookies.delete(NEXT_COOKIE);
  return res;
}
