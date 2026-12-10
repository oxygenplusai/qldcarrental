export interface RateLimitPolicy {
  windowMs: number
  maxRequests: number
  baseBlockMs: number
  maxBlockMs: number
}

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
  remaining: number
  limit: number
  blocked: boolean
}

interface RateLimitBucket {
  count: number
  resetAt: number
  blockedUntil: number
  violations: number
}

const buckets = new Map<string, RateLimitBucket>()

export const LOGIN_RATE_LIMIT_POLICY: RateLimitPolicy = {
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  baseBlockMs: 15 * 60 * 1000,
  maxBlockMs: 24 * 60 * 60 * 1000,
}

export const ADMIN_API_READ_RATE_LIMIT_POLICY: RateLimitPolicy = {
  windowMs: 60 * 1000,
  maxRequests: 120,
  baseBlockMs: 2 * 60 * 1000,
  maxBlockMs: 60 * 60 * 1000,
}

export const ADMIN_API_WRITE_RATE_LIMIT_POLICY: RateLimitPolicy = {
  windowMs: 60 * 1000,
  maxRequests: 40,
  baseBlockMs: 5 * 60 * 1000,
  maxBlockMs: 2 * 60 * 60 * 1000,
}

export const ADMIN_API_UPLOAD_RATE_LIMIT_POLICY: RateLimitPolicy = {
  windowMs: 10 * 60 * 1000,
  maxRequests: 10,
  baseBlockMs: 10 * 60 * 1000,
  maxBlockMs: 4 * 60 * 60 * 1000,
}

function getBucketKey(scope: string, key: string) {
  return `${scope}:${key}`
}

function cleanupExpiredBuckets(now: number) {
  for (const [bucketKey, bucket] of buckets.entries()) {
    if (bucket.blockedUntil <= now && bucket.resetAt <= now) {
      buckets.delete(bucketKey)
    }
  }
}

export function getClientIpFromForwardedFor(forwardedForHeader: string | null, fallback = "unknown") {
  if (!forwardedForHeader) {
    return fallback
  }

  return forwardedForHeader.split(",")[0]?.trim() || fallback
}

export function consumeRateLimit(scope: string, key: string, policy: RateLimitPolicy): RateLimitResult {
  const now = Date.now()
  cleanupExpiredBuckets(now)

  const bucketKey = getBucketKey(scope, key)
  const existing = buckets.get(bucketKey)
  const bucket: RateLimitBucket = existing
    ? { ...existing }
    : {
        count: 0,
        resetAt: now + policy.windowMs,
        blockedUntil: 0,
        violations: 0,
      }

  if (bucket.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.blockedUntil - now) / 1000)),
      remaining: 0,
      limit: policy.maxRequests,
      blocked: true,
    }
  }

  if (bucket.resetAt <= now) {
    bucket.count = 0
    bucket.resetAt = now + policy.windowMs
    bucket.violations = Math.max(0, bucket.violations - 1)
  }

  bucket.count += 1

  if (bucket.count > policy.maxRequests) {
    bucket.violations += 1

    const blockMs = Math.min(
      policy.baseBlockMs * 2 ** Math.max(0, bucket.violations - 1),
      policy.maxBlockMs
    )

    bucket.blockedUntil = now + blockMs
    buckets.set(bucketKey, bucket)

    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(blockMs / 1000)),
      remaining: 0,
      limit: policy.maxRequests,
      blocked: true,
    }
  }

  buckets.set(bucketKey, bucket)

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, policy.maxRequests - bucket.count),
    limit: policy.maxRequests,
    blocked: false,
  }
}
