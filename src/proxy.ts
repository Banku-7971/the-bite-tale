import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // Logged-out visitors never reach admin routes: real HTTP 307
  // before any rendering happens. (Membership for logged-in users
  // is enforced by the admin layout guard + RLS on top of this.)
  const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/reset-password"];
  if (
    !user &&
    pathname.startsWith("/admin") &&
    !PUBLIC_ADMIN_PATHS.includes(pathname)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    const redirect = NextResponse.redirect(url);
    response.cookies
      .getAll()
      .forEach((c) => redirect.cookies.set(c.name, c.value));
    return redirect;
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
