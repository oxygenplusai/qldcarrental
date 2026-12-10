import bcrypt from "bcrypt"
import { AdminRole, PrismaClient } from "@prisma/client"
import { PrismaMariaDb } from "@prisma/adapter-mariadb"
import nextEnv from "@next/env"

const { loadEnvConfig } = nextEnv
loadEnvConfig(process.cwd())

const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD
const name = process.env.ADMIN_NAME || "Rental Admin"
const role = Object.values(AdminRole).includes(process.env.ADMIN_ROLE)
  ? process.env.ADMIN_ROLE
  : AdminRole.SUPER_ADMIN
const databaseHost = process.env.DB_HOST
const databasePort = process.env.DB_PORT
const databaseUser = process.env.DB_USER
const databasePassword = process.env.DB_PASSWORD
const databaseName = process.env.DB_NAME

if (!email || !password) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local before running admin:bootstrap.")
  process.exit(1)
}

function normalizeDatabaseHost(hostname) {
  return hostname === "localhost" || hostname === "::1" ? "127.0.0.1" : hostname
}

function resolveDatabaseConfig() {
  const hasSplitConfig =
    typeof databaseHost !== "undefined" ||
    typeof databasePort !== "undefined" ||
    typeof databaseUser !== "undefined" ||
    typeof databasePassword !== "undefined" ||
    typeof databaseName !== "undefined"

  if (hasSplitConfig) {
    if (!databaseHost || !databaseUser || !databaseName) {
      console.error("Set DB_HOST, DB_USER, and DB_NAME before running admin:bootstrap.")
      process.exit(1)
    }

    return {
      host: normalizeDatabaseHost(databaseHost),
      port: Number(databasePort || 3306),
      user: databaseUser,
      password: databasePassword ?? "",
      database: databaseName,
    }
  }

  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    console.error("Set DATABASE_URL or DB_HOST/DB_USER/DB_NAME in .env.local before running admin:bootstrap.")
    process.exit(1)
  }

  const url = new URL(databaseUrl)

  return {
    host: normalizeDatabaseHost(url.hostname),
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
  }
}

const databaseConfig = resolveDatabaseConfig()

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb({
    host: databaseConfig.host,
    port: databaseConfig.port,
    user: databaseConfig.user,
    password: databaseConfig.password,
    database: databaseConfig.database,
    connectionLimit: 5,
    acquireTimeout: 2500,
    connectTimeout: 2500,
    socketTimeout: 5000,
  }),
})

try {
  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.admin.upsert({
    where: {
      email,
    },
    update: {
      name,
      passwordHash,
      role,
    },
    create: {
      name,
      email,
      passwordHash,
      role,
    },
  })

  console.log(`Admin account ready for ${email} with role ${role}.`)
} finally {
  await prisma.$disconnect()
}
