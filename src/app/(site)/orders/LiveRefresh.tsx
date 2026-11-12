"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export default function LiveRefresh({
  intervalMs = 15000,
  children,
}: {
  intervalMs?: number;
  children: ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(t);
  }, [router, intervalMs]);
  return <>{children}</>;
}
