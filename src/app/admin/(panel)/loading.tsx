export default function AdminLoading() {
  return (
    <div className="animate-pulse">
      <div className="h-9 w-56 rounded-xl bg-cream/10" />
      <p className="mt-2 h-4 w-72 rounded bg-cream/5" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-36 rounded-2xl border border-cream/10 bg-card" />
        ))}
      </div>
      <div className="mt-4 h-64 rounded-2xl border border-cream/10 bg-card" />
    </div>
  );
}
