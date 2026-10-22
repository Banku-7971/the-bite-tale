import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // Logged-out visitors never reach admin routes: real HTTP 307
  // before any rendering happens. (Membership for logged-in users
  // is enforced by the admin layout guard + RLS on top of this.)
  const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/reset-password"];
  if (
    !signedIn &&
    pathname.startsWith("/admin") &&
    !PUBLIC_ADMIN_PATHS.includes(pathname)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    const redirect = NextResponse.redirect(url);
    // Carry over any refreshed session cookies — with their security
    // attributes intact (secure / sameSite), not just the raw value.
    response.cookies.getAll().forEach((c) =>
      redirect.cookies.set({
        name: c.name,
        value: c.value,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      })
    );
    redirect.headers.set(
      "Cache-Control",
      "private, no-cache, no-store, must-revalidate, max-age=0"
    );
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
