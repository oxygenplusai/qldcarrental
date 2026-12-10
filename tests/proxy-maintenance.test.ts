import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import { NextRequest } from "next/server"
import { proxy } from "../proxy"

const maintenanceEnvironment = [
  "MAINTENANCE_MODE",
  "MAINTENANCE_USERNAME",
  "MAINTENANCE_PASSWORD",
] as const
const originalEnvironment = Object.fromEntries(
  maintenanceEnvironment.map((name) => [name, process.env[name]]),
)

afterEach(() => {
  for (const name of maintenanceEnvironment) {
    const value = originalEnvironment[name]

    if (value === undefined) {
      delete process.env[name]
    } else {
      process.env[name] = value
    }
  }
})

describe("maintenance mode proxy", { concurrency: 1 }, () => {
  it("does not protect the site when maintenance mode is disabled", async () => {
    process.env.MAINTENANCE_MODE = "false"

    const response = await proxy(requestFor("/"))

    assert.equal(response.status, 200)
  })

  it("challenges unauthenticated requests without caching or indexing them", async () => {
    enableMaintenance()

    const response = await proxy(requestFor("/reserve/test-car"))

    assert.equal(response.status, 401)
    assert.match(response.headers.get("www-authenticate") ?? "", /^Basic /)
    assert.equal(response.headers.get("cache-control"), "no-store, max-age=0")
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow, noarchive")
  })

  it("allows the configured username and password", async () => {
    enableMaintenance()

    const response = await proxy(
      requestFor("/", {
        authorization: `Basic ${Buffer.from("site-owner:a-long-private-password").toString("base64")}`,
      }),
    )

    assert.equal(response.status, 200)
    assert.equal(response.headers.get("x-middleware-request-authorization"), null)
  })

  it("rejects invalid credentials", async () => {
    enableMaintenance()

    const response = await proxy(
      requestFor("/", {
        authorization: `Basic ${Buffer.from("site-owner:wrong-password").toString("base64")}`,
      }),
    )

    assert.equal(response.status, 401)
  })

  it("protects application routes even when the URL contains a dot", async () => {
    enableMaintenance()

    const response = await proxy(requestFor("/private.route"))

    assert.equal(response.status, 401)
  })

  it("fails closed when maintenance credentials are missing", async () => {
    process.env.MAINTENANCE_MODE = "true"
    delete process.env.MAINTENANCE_USERNAME
    delete process.env.MAINTENANCE_PASSWORD

    const response = await proxy(requestFor("/"))

    assert.equal(response.status, 503)
    assert.equal(response.headers.get("www-authenticate"), null)
  })

  it("keeps the signed Stripe webhook publicly reachable", async () => {
    enableMaintenance()

    const response = await proxy(requestFor("/api/stripe/webhook"))

    assert.equal(response.status, 200)
  })
})

function enableMaintenance() {
  process.env.MAINTENANCE_MODE = "true"
  process.env.MAINTENANCE_USERNAME = "site-owner"
  process.env.MAINTENANCE_PASSWORD = "a-long-private-password"
}

function requestFor(pathname: string, headers?: HeadersInit) {
  return new NextRequest(`https://qldcarhire.com.au${pathname}`, { headers })
}
