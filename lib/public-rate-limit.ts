import { createHash } from "node:crypto"
import { Prisma } from "@prisma/client"
import { ApiError } from "@/lib/api"
import { getClientIpFromForwardedFor } from "@/lib/auth/rate-limit"
import { prisma } from "@/lib/prisma"

interface PublicRateLimitPolicy {
  windowMs: number
  maxRequests: number
  baseBlockMs: number
  maxBlockMs: number
}

interface PublicRateLimitBucket {
  count: number
  resetAt: Date
  blockedUntil: Date | null
  violations: number
}

export type PublicRateLimitScope =
  | "reservation_quote"
  | "reservation_checkout_session"
  | "reservation_payment_checkout"

export interface PublicRateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
  remaining: number
  limit: number
}

interface PublicRateLimitStore {
  find(scope: string, keyHash: string): Promise<PublicRateLimitBucket | null>
  create(scope: string, keyHash: string, resetAt: Date): Promise<void>
  reset(scope: string, keyHash: string, resetAt: Date, violations: number): Promise<void>
  increment(scope: string, keyHash: string): Promise<void>
  block(scope: string, keyHash: string, blockedUntil: Date): Promise<void>
  cleanup(now: Date): Promise<void>
}

export const PUBLIC_RATE_LIMIT_POLICIES: Record<PublicRateLimitScope, PublicRateLimitPolicy> = {
  reservation_quote: {
    windowMs: 60 * 1000,
    maxRequests: 60,
    baseBlockMs: 60 * 1000,
    maxBlockMs: 15 * 60 * 1000,
  },
  reservation_checkout_session: {
    windowMs: 10 * 60 * 1000,
    maxRequests: 12,
    baseBlockMs: 10 * 60 * 1000,
    maxBlockMs: 60 * 60 * 1000,
  },
  reservation_payment_checkout: {
    windowMs: 10 * 60 * 1000,
    maxRequests: 8,
    baseBlockMs: 10 * 60 * 1000,
    maxBlockMs: 2 * 60 * 60 * 1000,
  },
}

const prismaPublicRateLimitStore: PublicRateLimitStore = {
  async find(scope, keyHash) {
    return prisma.publicRateLimit.findUnique({
      where: {
        scope_keyHash: {
          scope,
          keyHash,
        },
      },
      select: {
        count: true,
        resetAt: true,
        blockedUntil: true,
        violations: true,
      },
    })
  },
  async create(scope, keyHash, resetAt) {
    await prisma.publicRateLimit.create({
      data: {
        scope,
        keyHash,
        count: 1,
        resetAt,
      },
    })
  },
  async reset(scope, keyHash, resetAt, violations) {
    await prisma.publicRateLimit.update({
      where: {
        scope_keyHash: {
          scope,
          keyHash,
        },
      },
      data: {
        count: 1,
        resetAt,
        blockedUntil: null,
        violations,
      },
    })
  },
  async increment(scope, keyHash) {
    await prisma.publicRateLimit.update({
      where: {
        scope_keyHash: {
          scope,
          keyHash,
        },
      },
      data: {
        count: {
          increment: 1,
        },
      },
    })
  },
  async block(scope, keyHash, blockedUntil) {
    await prisma.publicRateLimit.update({
      where: {
        scope_keyHash: {
          scope,
          keyHash,
        },
      },
      data: {
        count: {
          increment: 1,
        },
        violations: {
          increment: 1,
        },
        blockedUntil,
      },
    })
  },
  async cleanup(now) {
    await prisma.publicRateLimit.deleteMany({
      where: {
        resetAt: {
          lt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        },
        OR: [
          {
            blockedUntil: null,
          },
          {
            blockedUntil: {
              lt: now,
            },
          },
        ],
      },
    })
  },
}

export async function enforcePublicRateLimit(
  request: Request,
  scope: PublicRateLimitScope,
  dependencies: {
    now?: Date
    store?: PublicRateLimitStore
  } = {}
) {
  const result = await consumePublicRateLimit({
    scope,
    key: getPublicRateLimitKey(request),
    now: dependencies.now ?? new Date(),
    store: dependencies.store ?? prismaPublicRateLimitStore,
  })

  if (!result.allowed) {
    throw new ApiError("Too many requests. Please wait a moment and try again.", 429)
  }

  return result
}

export async function consumePublicRateLimit(input: {
  scope: PublicRateLimitScope
  key: string
  now?: Date
  store?: PublicRateLimitStore
}): Promise<PublicRateLimitResult> {
  const policy = PUBLIC_RATE_LIMIT_POLICIES[input.scope]
  const now = input.now ?? new Date()
  const store = input.store ?? prismaPublicRateLimitStore
  const keyHash = hashPublicRateLimitKey(input.key)

  await store.cleanup(now)

  const bucket = await store.find(input.scope, keyHash)
  const resetAt = new Date(now.getTime() + policy.windowMs)

  if (!bucket) {
    try {
      await store.create(input.scope, keyHash, resetAt)
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error
      }

      await store.increment(input.scope, keyHash)
    }

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: policy.maxRequests - 1,
      limit: policy.maxRequests,
    }
  }

  if (bucket.blockedUntil && bucket.blockedUntil.getTime() > now.getTime()) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.blockedUntil.getTime() - now.getTime()) / 1000)),
      remaining: 0,
      limit: policy.maxRequests,
    }
  }

  if (bucket.resetAt.getTime() <= now.getTime()) {
    await store.reset(input.scope, keyHash, resetAt, Math.max(0, bucket.violations - 1))

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: policy.maxRequests - 1,
      limit: policy.maxRequests,
    }
  }

  if (bucket.count + 1 > policy.maxRequests) {
    const nextViolationCount = bucket.violations + 1
    const blockMs = Math.min(policy.baseBlockMs * 2 ** Math.max(0, nextViolationCount - 1), policy.maxBlockMs)

    await store.block(input.scope, keyHash, new Date(now.getTime() + blockMs))

    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(blockMs / 1000)),
      remaining: 0,
      limit: policy.maxRequests,
    }
  }

  await store.increment(input.scope, keyHash)

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, policy.maxRequests - bucket.count - 1),
    limit: policy.maxRequests,
  }
}

function getPublicRateLimitKey(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")
  const realIp = request.headers.get("x-real-ip")
  const userAgent = request.headers.get("user-agent")?.slice(0, 180) || "unknown-agent"
  const ip = getClientIpFromForwardedFor(forwardedFor, realIp || "unknown")

  return `${ip}|${userAgent}`
}

function hashPublicRateLimitKey(key: string) {
  return createHash("sha256").update(key).digest("hex")
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}
