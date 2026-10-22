// Best-effort, per-instance rate limiting.
//
// Serverless instances are ephemeral, so this is an *advisory* first line of
// defence only. The authoritative, race-free limits live in Postgres
// (place_order() enforces 5 orders / phone / hour; Supabase Auth rate-limits
// sign-ins and OTP sends).

const MAX_BUCKETS = 5000;

// Map<string, number[]> — timestamps of recent hits per key.
// Insertion order is maintained as "least recently used first" so eviction
// never wipes every counter at once (an attacker used to be able to reset
// all throttles by spamming thousands of unique keys).
const buckets = new Map<string, number[]>();

/**
 * Records a hit for `key`.
 * @returns true when the caller is still within the limit, false when blocked.
 */
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const previous = buckets.get(key) ?? [];
  const fresh = previous.filter((t) => now - t < windowMs);
  fresh.push(now);

  // Re-insert so the map stays ordered least-recently-used → most-recent.
  buckets.delete(key);
  buckets.set(key, fresh);

  if (buckets.size > MAX_BUCKETS) {
    const oldest = buckets.keys().next();
    if (!oldest.done) buckets.delete(oldest.value);
  }

  return fresh.length <= max;
}

/** Clears a single bucket (used after a successful privileged action). */
export function resetLimit(key: string): void {
  buckets.delete(key);
}
