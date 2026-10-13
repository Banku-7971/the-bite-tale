"use client";

import { useEffect } from "react";

// Applies the festival theme (CSS vars) to <body>. Direct DOM write —
// no state, so no prerender/hydration issues.
export default function FestivalTheme({ id }: { id: string | null }) {
  useEffect(() => {
    if (id) document.body.dataset.festival = id;
    else delete document.body.dataset.festival;
  }, [id]);
  return null;
}
