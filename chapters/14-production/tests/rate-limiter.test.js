// Chapter 14 — Going to Production
// Tests for the RateLimiter using node:test
// Run: node --test chapters/14-production/tests/rate-limiter.test.js

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RateLimiter } from "../src/rate-limiter.js";

describe("RateLimiter", () => {
  it("should allow requests within limit", () => {
    const limiter = new RateLimiter({ maxRequestsPerMinute: 10 });
    const result = limiter.check("user1");
    assert.strictEqual(result.allowed, true);
  });

  it("should reject requests over limit", () => {
    const limiter = new RateLimiter({ maxRequestsPerMinute: 2 });
    limiter.consume("user1", 0);
    limiter.consume("user1", 0);

    const result = limiter.check("user1");
    assert.strictEqual(result.allowed, false);
    assert.strictEqual(result.reason, "request_limit");
  });

  it("should track separate buckets per user", () => {
    const limiter = new RateLimiter({ maxRequestsPerMinute: 1 });
    limiter.consume("user1", 0);

    assert.strictEqual(limiter.check("user1").allowed, false);
    assert.strictEqual(limiter.check("user2").allowed, true);
  });
});
