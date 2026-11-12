
const MAX_BUCKETS = 5000;

const buckets = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const previous = buckets.get(key) ?? [];
  const fresh = previous.filter((t) => now - t < windowMs);
  fresh.push(now);

  buckets.delete(key);
  buckets.set(key, fresh);

  if (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next();
    if (!oldest.done) buckets.delete(oldest.value);
  }

  return fresh.length <= max;
}

export function resetLimit(key: string): void {
  buckets.delete(key);
}
