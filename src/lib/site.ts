export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://the-bite-tale.vercel.app";

export const SITE_NAME = "The Bite Tale";

export function canonical(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}
