// Chapter 14 — Going to Production
// RateLimiter — token bucket with sliding refill, per user.

export class RateLimiter {
  constructor({ maxTokensPerMinute = 100000, maxRequestsPerMinute = 30 } = {}) {
    this.maxTokensPerMinute = maxTokensPerMinute;
    this.maxRequestsPerMinute = maxRequestsPerMinute;
    this.buckets = new Map();
  }

  getBucket(userId) {
    if (!this.buckets.has(userId)) {
      this.buckets.set(userId, {
        tokens: this.maxTokensPerMinute,
        requests: this.maxRequestsPerMinute,
        lastRefill: Date.now(),
      });
    }

    const bucket = this.buckets.get(userId);

    const now = Date.now();
    const elapsed = now - bucket.lastRefill;
    const minutesFraction = elapsed / 60000;

    bucket.tokens = Math.min(
      this.maxTokensPerMinute,
      bucket.tokens + minutesFraction * this.maxTokensPerMinute
    );
    bucket.requests = Math.min(
      this.maxRequestsPerMinute,
      bucket.requests + minutesFraction * this.maxRequestsPerMinute
    );
    bucket.lastRefill = now;

    return bucket;
  }

  check(userId) {
    const bucket = this.getBucket(userId);

    if (bucket.requests < 1) {
      const waitTime = ((1 - bucket.requests) / this.maxRequestsPerMinute) * 60;
      return {
        allowed: false,
        reason: "request_limit",
        retryAfter: Math.ceil(waitTime),
      };
    }

    return { allowed: true, remainingRequests: Math.floor(bucket.requests) };
  }

  consume(userId, tokensUsed) {
    const bucket = this.getBucket(userId);
    bucket.requests -= 1;
    bucket.tokens -= tokensUsed;
  }

  getStatus(userId) {
    const bucket = this.getBucket(userId);
    return {
      remainingTokens: Math.floor(bucket.tokens),
      remainingRequests: Math.floor(bucket.requests),
      maxTokensPerMinute: this.maxTokensPerMinute,
      maxRequestsPerMinute: this.maxRequestsPerMinute,
    };
  }
}
