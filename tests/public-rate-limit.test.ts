import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { PUBLIC_RATE_LIMIT_POLICIES, consumePublicRateLimit } from "../lib/public-rate-limit"

describe("public reservation rate limiting", () => {
  it("allows normal quote traffic but blocks scripted excess requests", async () => {
    const store = createMemoryRateLimitStore()
    const now = new Date("2026-09-15T00:00:00.000Z")
    const policy = PUBLIC_RATE_LIMIT_POLICIES.reservation_quote

    for (let requestNumber = 0; requestNumber < policy.maxRequests; requestNumber += 1) {
      const result = await consumePublicRateLimit({
        scope: "reservation_quote",
        key: "203.0.113.10|test-agent",
        now,
        store,
      })

      assert.equal(result.allowed, true)
    }

    const blocked = await consumePublicRateLimit({
      scope: "reservation_quote",
      key: "203.0.113.10|test-agent",
      now,
      store,
    })

    assert.equal(blocked.allowed, false)
    assert.equal(blocked.remaining, 0)
    assert.equal(blocked.retryAfterSeconds > 0, true)
  })

  it("keeps provider-neutral payment checkout creation tightly rate-limited", () => {
    assert.equal(
      PUBLIC_RATE_LIMIT_POLICIES.reservation_payment_checkout.maxRequests <
        PUBLIC_RATE_LIMIT_POLICIES.reservation_quote.maxRequests,
      true,
    )
  })
})

function createMemoryRateLimitStore() {
  const buckets = new Map<
    string,
    {
      count: number
      resetAt: Date
      blockedUntil: Date | null
      violations: number
    }
  >()

  return {
    async find(scope: string, keyHash: string) {
      return buckets.get(`${scope}:${keyHash}`) ?? null
    },
    async create(scope: string, keyHash: string, resetAt: Date) {
      buckets.set(`${scope}:${keyHash}`, {
        count: 1,
        resetAt,
        blockedUntil: null,
        violations: 0,
      })
    },
    async reset(scope: string, keyHash: string, resetAt: Date, violations: number) {
      buckets.set(`${scope}:${keyHash}`, {
        count: 1,
        resetAt,
        blockedUntil: null,
        violations,
      })
    },
    async increment(scope: string, keyHash: string) {
      const bucket = buckets.get(`${scope}:${keyHash}`)

      assert.ok(bucket)
      bucket.count += 1
    },
    async block(scope: string, keyHash: string, blockedUntil: Date) {
      const bucket = buckets.get(`${scope}:${keyHash}`)

      assert.ok(bucket)
      bucket.count += 1
      bucket.violations += 1
      bucket.blockedUntil = blockedUntil
    },
    async cleanup() {
      return
    },
  }
}
