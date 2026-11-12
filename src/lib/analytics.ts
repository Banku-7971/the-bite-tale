import { createPublicClient } from "@/lib/supabase/public";

export const VISITOR_COOKIE = "tbt_vid";
export const SESSION_COOKIE = "tbt_sid";

export const VISITOR_MAX_AGE = 60 * 60 * 24 * 365;
export const SESSION_MAX_AGE = 60 * 30;

export function sourceFromReferrer(referrer: string | null): string {
  if (!referrer) return "direct";
  let host = "";
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return "other";
  }
  if (!host) return "direct";
  if (host.includes("google")) return "google";
  if (host.includes("instagram")) return "instagram";
  if (host.includes("facebook") || host.includes("fb.")) return "facebook";
  if (host.includes("wa.me") || host.includes("whatsapp")) return "whatsapp";
  if (host.includes("youtube")) return "youtube";
  if (host.includes("bing")) return "bing";
  if (host === "the-bite-tale.vercel.app" || host.includes("thebitetale")) {
    return "internal";
  }
  return "other";
}

export function deviceFromHeaders(headers: Headers): string {
  const ua = headers.get("user-agent") ?? "";
  const mobileHint = headers.get("sec-ch-ua-mobile");
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet";
  if (mobileHint === "?1") return "mobile";
  if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return "mobile";
  return "desktop";
}

export function isTrackablePath(pathname: string): boolean {
  if (!pathname.startsWith("/")) return false;
  if (pathname.startsWith("/api")) return false;
  if (pathname.startsWith("/_next")) return false;
  if (pathname.startsWith("/admin67")) return false;
  if (pathname === "/robots.txt") return false;
  if (pathname === "/sitemap.xml") return false;
  if (pathname === "/favicon.ico") return false;
  if (/\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|json|txt|xml|webmanifest)$/i.test(pathname)) {
    return false;
  }
  return true;
}

export async function trackPageView(opts: {
  path: string;
  referrer: string | null;
  visitorId: string;
  sessionId: string;
  device: string;
  isNewVisitor: boolean;
}): Promise<void> {
  try {
    const supabase = createPublicClient();
    await supabase.rpc("track_page_view", {
      p_path: opts.path,
      p_referrer: opts.referrer,
      p_source: sourceFromReferrer(opts.referrer),
      p_visitor_id: opts.visitorId,
      p_session_id: opts.sessionId,
      p_device: opts.device,
      p_is_new_visitor: opts.isNewVisitor,
    });
  } catch {
  }
}
