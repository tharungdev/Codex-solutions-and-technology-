const MAX_RATE_LIMIT_KEYS = 5000;

const rateLimitBuckets = new Map<string, number[]>();

export function clearRateLimitCacheForTests(): void {
  rateLimitBuckets.clear();
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;

  if (rateLimitBuckets.size > MAX_RATE_LIMIT_KEYS) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      const kept = timestamps.filter((t) => t > cutoff);
      if (kept.length === 0) {
        rateLimitBuckets.delete(key);
      } else {
        rateLimitBuckets.set(key, kept);
      }
    }
    while (rateLimitBuckets.size > MAX_RATE_LIMIT_KEYS) {
      const oldest = rateLimitBuckets.keys().next().value;
      if (!oldest) break;
      rateLimitBuckets.delete(oldest);
    }
  }

  const existing = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > cutoff);
  if (existing.length >= maxRequests) {
    const oldestInWindow = existing[0] || now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - now) / 1000)
    );
    rateLimitBuckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  rateLimitBuckets.set(bucketKey, existing);
  return { allowed: true };
}
