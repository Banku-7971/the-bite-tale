import type { NextRequest } from "next/server";
import { daypartOf, kolkataParts } from "@/lib/festivals";

// Server wall-clock — the single source of time truth for the UI.
// Reading the request opts this route out of static rendering.
export async function GET(request: NextRequest) {
  request.nextUrl.searchParams.get("t");
  const now = new Date();
  const { hour } = kolkataParts(now);
  return Response.json({
    bucket: Math.floor(now.getTime() / 300000),
    daypart: daypartOf(hour),
  });
}
