import { spawnSync } from "node:child_process"

const checks = [
  {
    name: "Lint",
    command: "npm run lint",
    required: true,
    help: "Fix ESLint issues before deployment.",
  },
  {
    name: "Sanitization audit",
    command: "npm run security:audit-sanitization",
    required: true,
    help: "Ensure sanitize helpers still block unsafe content.",
  },
  {
    name: "Production build",
    command: "npm run build",
    required: true,
    help: "Build must pass before release.",
  },
  {
    name: "Prisma migration status",
    command: "npx prisma migrate status",
    required: true,
    help: "Apply pending migrations in the deploy environment using `prisma migrate deploy`.",
  },
]

function runCheck(check) {
  console.log(`\n==> ${check.name}`)
  const result = spawnSync(check.command, {
    stdio: "inherit",
    shell: true,
    env: process.env,
  })

  return {
    ...check,
    passed: result.status === 0,
  }
}

console.log("Running predeploy checklist...")

const results = checks.map(runCheck)
const failed = results.filter((result) => !result.passed)

if (failed.length === 0) {
  console.log("\nPredeploy checklist passed.")
  process.exit(0)
}

console.error(`\nPredeploy checklist failed (${failed.length}/${results.length} checks).`)
for (const failure of failed) {
  console.error(`- ${failure.name}: ${failure.help}`)
}

process.exit(1)
