import { Sparkles } from "lucide-react";
import type { FestivalState } from "@/lib/festivals";

// Thin announcement strip above the navbar. Rendered server-side from the
// festival state, so crawlers and no-JS visitors see it too.
export default function FestivalBanner({
  festival,
}: {
  festival: FestivalState;
}) {
  if (!festival.id || !festival.greeting) return null;

  return (
    <div className="festival-banner" data-f={festival.id}>
      <p className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.18em] text-cream sm:text-[13px]">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span>
          {festival.greeting}
          {festival.dayName ? ` · ${festival.dayName}` : ""}
        </span>
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
      </p>
    </div>
  );
}
