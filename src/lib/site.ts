// Canonical public URL of the site. Used for sitemap, robots,
// Open Graph and canonical links. Change this if the production
// domain ever changes.
// NOTE: must be the public production domain — the *-projects.vercel.app
// preview URL sits behind Vercel's login wall and is useless to Google.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://the-bite-tale.vercel.app";

export const SITE_NAME = "The Bite Tale";

/** Absolute canonical URL for a path ("" for the home page). */
export function canonical(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}
