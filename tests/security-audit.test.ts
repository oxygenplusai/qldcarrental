import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { describe, it } from "node:test"

const repoRoot = process.cwd()

describe("reservation and admin security audit", () => {
  it("keeps protected admin API routes behind server-side authentication", async () => {
    const adminRouteFiles = await listFiles(path.join(repoRoot, "app", "api", "admin"))
    const publicAdminRoutes = new Set([
      path.join(repoRoot, "app", "api", "admin", "login", "route.ts"),
      path.join(repoRoot, "app", "api", "admin", "logout", "route.ts"),
    ])

    for (const routeFile of adminRouteFiles.filter((file) => file.endsWith("route.ts"))) {
      if (publicAdminRoutes.has(routeFile)) {
        continue
      }

      const source = await readFile(routeFile, "utf8")

      assert.match(source, /requireAdmin\(/, `${path.relative(repoRoot, routeFile)} must call requireAdmin()`)
    }
  })

  it("does not use unsafe raw SQL or direct HTML sinks", async () => {
    const sourceFiles = (
      await Promise.all([
        listFiles(path.join(repoRoot, "app", "api")),
        listFiles(path.join(repoRoot, "lib", "services")),
        listFiles(path.join(repoRoot, "lib", "validation")),
        [path.join(repoRoot, "components", "reservation-page-client.tsx")],
      ])
    ).flat()
    const searchableFiles = sourceFiles.filter((file) => {
      const relativePath = path.relative(repoRoot, file)

      return (
        !relativePath.startsWith(".next") &&
        !relativePath.startsWith("node_modules") &&
        !relativePath.startsWith(".git") &&
        /\.(ts|tsx|js|jsx)$/.test(file)
      )
    })

    for (const file of searchableFiles) {
      const source = await readFile(file, "utf8")
      const relativePath = path.relative(repoRoot, file)

      if (relativePath === path.join("tests", "security-audit.test.ts")) {
        continue
      }

      assert.equal(source.includes("$queryRawUnsafe"), false, `${relativePath} must not use $queryRawUnsafe`)
      assert.equal(source.includes("$executeRawUnsafe"), false, `${relativePath} must not use $executeRawUnsafe`)
      assert.equal(source.includes("dangerouslySetInnerHTML"), false, `${relativePath} must not use dangerouslySetInnerHTML`)
      assert.equal(source.includes(".innerHTML"), false, `${relativePath} must not assign/read innerHTML directly`)
    }
  })

  it("rate-limits expensive public reservation operations but not provider webhooks", async () => {
    const reservationRouteFiles = [
      path.join(repoRoot, "app", "api", "reservation", "quote", "route.ts"),
      path.join(repoRoot, "app", "api", "reservation", "checkout-session", "route.ts"),
      path.join(repoRoot, "app", "api", "reservation", "payment-checkout", "route.ts"),
    ]

    for (const routeFile of reservationRouteFiles) {
      const source = await readFile(routeFile, "utf8")

      assert.match(
        source,
        /enforcePublicRateLimit\(/,
        `${path.relative(repoRoot, routeFile)} must enforce public rate limiting`
      )
    }

    const stripeWebhookRoute = await readFile(path.join(repoRoot, "app", "api", "stripe", "webhook", "route.ts"), "utf8")

    assert.equal(
      stripeWebhookRoute.includes("enforcePublicRateLimit"),
      false,
      "Stripe webhooks must not be blocked by public browser rate limits",
    )
  })

  it("marks reservation payment responses and confirmation pages as non-cacheable", async () => {
    const noStoreRouteFiles = [
      path.join(repoRoot, "app", "api", "reservation", "quote", "route.ts"),
      path.join(repoRoot, "app", "api", "reservation", "checkout-session", "route.ts"),
      path.join(repoRoot, "app", "api", "reservation", "payment-checkout", "route.ts"),
      path.join(repoRoot, "app", "api", "stripe", "webhook", "route.ts"),
    ]

    for (const routeFile of noStoreRouteFiles) {
      const source = await readFile(routeFile, "utf8")

      assert.match(source, /noStoreJson\(/, `${path.relative(repoRoot, routeFile)} must return no-store JSON`)
    }

    const confirmationPage = await readFile(
      path.join(repoRoot, "app", "checkout", "confirmation", "page.tsx"),
      "utf8"
    )

    assert.match(confirmationPage, /dynamic\s*=\s*"force-dynamic"/)
    assert.match(confirmationPage, /revalidate\s*=\s*0/)
  })

  it("keeps payment logs focused on reconciliation identifiers, not secrets", async () => {
    const paymentLogger = await readFile(path.join(repoRoot, "lib", "payment-logging.ts"), "utf8")

    assert.equal(paymentLogger.includes("accessToken"), false, "payment logger must not accept access tokens")
    assert.equal(paymentLogger.includes("customerDetails"), false, "payment logger must not accept full customer details")
    assert.match(paymentLogger, /confirmationNumber/)
    assert.match(paymentLogger, /providerWebhookEventId/)
    assert.match(paymentLogger, /providerCheckoutId/)
    assert.match(paymentLogger, /providerPaymentId/)
  })

  it("keeps the active payment schema Stripe-only and removes legacy Square storage", async () => {
    const schema = await readFile(path.join(repoRoot, "prisma", "schema.prisma"), "utf8")
    const foundationMigration = await readFile(
      path.join(
        repoRoot,
        "prisma",
        "migrations",
        "20261115090000_add_provider_neutral_payment_foundation",
        "migration.sql",
      ),
      "utf8",
    )
    const removalMigration = await readFile(
      path.join(
        repoRoot,
        "prisma",
        "migrations",
        "20261115150000_remove_square_legacy_storage",
        "migration.sql",
      ),
      "utf8",
    )

    assert.equal(/SquareWebhookEvent|squarePayment|squareOrder|providerOrderId|providerReceiptUrl/.test(schema), false)
    assert.equal(/'SQUARE'|providerOrderId|providerReceiptUrl|SquareWebhookEvent/.test(foundationMigration), false)
    assert.match(removalMigration, /DROP TABLE `SquareWebhookEvent`/)
    assert.match(removalMigration, /`paidReservationKey` = NULL/)
    assert.match(removalMigration, /WHERE `status` <> 'PAID'/)
    assert.match(removalMigration, /`status` = 'EXPIRED'/)
    assert.match(removalMigration, /`paidAt` = NULL/)
    assert.match(removalMigration, /`status` = 'PAYMENT_STARTED'/)
    assert.match(removalMigration, /`expiresAt` <= CURRENT_TIMESTAMP\(3\)/)

    for (const column of [
      "squareEnvironment",
      "squareIdempotencyKey",
      "squarePaymentLinkId",
      "squarePaymentLinkUrl",
      "squareOrderId",
      "squarePaymentId",
      "squarePaymentStatus",
      "squareReceiptNumber",
      "squareReceiptUrl",
      "squareCheckoutCreatedAt",
    ]) {
      assert.equal(removalMigration.includes(`DROP COLUMN \`${column}\``), true)
    }
  })
})

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = await Promise.all(
    entries.map(async (entry) => {
      const absolutePath = path.join(directory, entry.name)

      if (entry.isDirectory()) {
        return listFiles(absolutePath)
      }

      return [absolutePath]
    })
  )

  return files.flat()
}
