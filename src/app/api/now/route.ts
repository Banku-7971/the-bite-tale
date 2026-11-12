import type { NextRequest } from "next/server";
import { daypartOf, kolkataParts } from "@/lib/festivals";

export async function GET(request: NextRequest) {
  void request.nextUrl.searchParams.get("t");
  const now = new Date();
  const { hour } = kolkataParts(now);
  return Response.json(
    {
      bucket: Math.floor(now.getTime() / 300000),
      daypart: daypartOf(hour),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
