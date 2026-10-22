import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/middleware";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  VISITOR_COOKIE,
  VISITOR_MAX_AGE,
  deviceFromHeaders,
  isTrackablePath,
  trackPageView,
} from "./lib/analytics";

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { response, signedIn } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  // Logged-out visitors never reach admin routes: real HTTP 307
  // before any rendering happens. (Membership for logged-in users
  // is enforced by the admin layout guard + RLS on top of this.)
  const PUBLIC_ADMIN_PATHS = ["/admin67/login", "/admin67/reset-password"];
  if (
    !signedIn &&
    pathname.startsWith("/admin67") &&
    !PUBLIC_ADMIN_PATHS.includes(pathname)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin67/login";
    const redirect = NextResponse.redirect(url);
    response.cookies
      .getAll()
      .forEach((c) =>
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

  // ── First-party traffic tracking ─────────────────────────────────────
  // Only real top-level document navigations are counted — RSC payloads,
  // prefetches and static assets are skipped.
  const isDocument = request.headers.get("sec-fetch-dest") === "document";
  if (isDocument && isTrackablePath(pathname)) {
    const existingVisitor = request.cookies.get(VISITOR_COOKIE)?.value;
    const visitorId = existingVisitor ?? crypto.randomUUID();
    const isNewVisitor = !existingVisitor;

    const existingSession = request.cookies.get(SESSION_COOKIE)?.value;
    const sessionId = existingSession ?? crypto.randomUUID();

    const secure = process.env.NODE_ENV === "production";
    response.cookies.set({
      name: VISITOR_COOKIE,
      value: visitorId,
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure,
      maxAge: VISITOR_MAX_AGE,
    });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: sessionId,
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure,
      maxAge: SESSION_MAX_AGE,
    });

    event.waitUntil(
      trackPageView({
        path: pathname + (search || ""),
        referrer: request.headers.get("referer"),
        visitorId,
        sessionId,
        device: deviceFromHeaders(request.headers),
        isNewVisitor,
      })
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
