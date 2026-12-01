interface TokenBucket {
  tokens: number;
  lastRefill: number;
}

const limiters = new Map<string, TokenBucket>();

// Limits definitions: Refill amount and window size (1 hour)
const TIER_LIMITS = {
  free: { maxTokens: 15, refillIntervalMs: 3600000 },
  pro: { maxTokens: 120, refillIntervalMs: 3600000 },
  enterprise: { maxTokens: 1000, refillIntervalMs: 3600000 }
};

export function isRateLimited(
  identifier: string,
  tier: "free" | "pro" | "enterprise"
): { limited: boolean; limit: number; remaining: number; retryAfterMs: number } {
  const limits = TIER_LIMITS[tier] || TIER_LIMITS.free;
  const now = Date.now();
  
  const bucketKey = `${identifier}:${tier}`;
  let bucket = limiters.get(bucketKey);

  if (!bucket) {
    bucket = {
      tokens: limits.maxTokens,
      lastRefill: now
    };
    limiters.set(bucketKey, bucket);
  } else {
    // Calculate refilled tokens since last check
    const timeElapsed = now - bucket.lastRefill;
    if (timeElapsed > 0) {
      const tokensToAdd = Math.floor(timeElapsed / (limits.refillIntervalMs / limits.maxTokens));
      if (tokensToAdd > 0) {
        bucket.tokens = Math.min(limits.maxTokens, bucket.tokens + tokensToAdd);
        bucket.lastRefill = now;
      }
    }
  }

  if (bucket.tokens > 0) {
    bucket.tokens--;
    return {
      limited: false,
      limit: limits.maxTokens,
      remaining: bucket.tokens,
      retryAfterMs: 0
    };
  }

  // Token depleted, calculate retry after
  const timeToRefillOneToken = limits.refillIntervalMs / limits.maxTokens;
  const nextRefillTime = bucket.lastRefill + timeToRefillOneToken;
  const retryAfterMs = Math.max(0, nextRefillTime - now);

  return {
    limited: true,
    limit: limits.maxTokens,
    remaining: 0,
    retryAfterMs
  };
}
