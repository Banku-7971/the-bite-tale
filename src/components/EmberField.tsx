// Ambient ember fireflies — always on, deterministic positions so the
// server render and hydration match exactly (no Math.random, no dates).
export default function EmberField() {
  const dots = Array.from({ length: 16 }, (_, i) => ({
    i,
    left: (i * 53 + 13) % 100,
    delay: -((i * 1.93) % 11),
    duration: 8 + (i % 4) * 2.2,
    size: 3 + (i % 3) * 2,
  }));

  return (
    <div className="ember-field" aria-hidden="true">
      {dots.map((d) => (
        <span
          key={d.i}
          style={{
            left: `${d.left}%`,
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
