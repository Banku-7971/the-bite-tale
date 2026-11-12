"use client";

import { useEffect } from "react";

export default function FestivalTheme({ id }: { id: string | null }) {
  useEffect(() => {
    if (id) document.body.dataset.festival = id;
    else delete document.body.dataset.festival;
  }, [id]);
  return null;
}
