import type { FestivalState } from "@/lib/festivals";

const FX_VARS: Record<string, Record<string, string>> = {
  petals: { "--fx-a": "#fff7f0", "--fx-b": "#e8862e" },
  sparks: { "--fx-a": "#ffd23f", "--fx-b": "#ff7a1a" },
  gulal: { "--fx-a": "#ff5a8a", "--fx-b": "#4aa8ff" },
  glow: { "--fx-a": "#ff5a3c", "--fx-b": "#e9a319" },
  snow: { "--fx-a": "#ffffff", "--fx-b": "#cfe8ff" },
};

// Deterministic particle field — positions derive from the index, so the
// server render and the client hydrate byte-identical (no Math.random).
export default function FestivalEffects({
  festival,
}: {
  festival: FestivalState;
}) {
  if (festival.fx === "none") return null;

  const COUNT = festival.fx === "glow" ? 10 : 26;
  const dots = Array.from({ length: COUNT }, (_, i) => {
    const left = (i * 41 + 7) % 100;
    const delay = -((i * 1.37) % 9);
    const duration = 7 + (i % 5) * 1.6;
    const size = festival.fx === "glow" ? 90 + (i % 3) * 50 : 4 + (i % 3) * 2.5;
    const top = festival.fx === "glow" ? (i * 53 + 11) % 100 : undefined;
    return { i, left, delay, duration, size, top };
  });

  return (
    <div
      className={`fx-field fx-${festival.fx}`}
      style={FX_VARS[festival.fx] as React.CSSProperties}
      aria-hidden="true"
    >
      {dots.map((d) => (
        <span
          key={d.i}
          style={{
            left: `${d.left}%`,
            top: d.top !== undefined ? `${d.top}%` : undefined,
            width: d.size,
            height: d.size,
            animationDelay: `${d.delay}s`,
            animationDuration: `${d.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
