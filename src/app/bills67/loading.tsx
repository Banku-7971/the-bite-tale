// POS pages are session-dependent and block on the server (instant = false).
// This skeleton paints the moment a navigation starts, so taps never feel dead.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading…">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-2">
          <div className="h-8 w-44 animate-pulse rounded-lg bg-cream/10" />
          <div className="h-3.5 w-64 animate-pulse rounded bg-cream/10" />
        </div>
        <div className="h-10 w-28 animate-pulse rounded-full bg-gold/25" />
      </div>
      <div className="mt-6 space-y-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="premium-card flex items-center gap-4 p-4">
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-cream/10" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 animate-pulse rounded bg-cream/10" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-cream/10" />
            </div>
            <div className="h-6 w-20 animate-pulse rounded-full bg-cream/10" />
            <div className="h-8 w-24 animate-pulse rounded-full bg-cream/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
