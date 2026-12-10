import { PrismaMariaDb } from "@prisma/adapter-mariadb"
import { PrismaClient } from "@prisma/client"
import { resolveDatabaseConfig } from "@/lib/database-config"

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

const DATABASE_ACQUIRE_TIMEOUT_MS = 10_000
const DATABASE_CONNECT_TIMEOUT_MS = 10_000
const DATABASE_SOCKET_TIMEOUT_MS = 5_000

function createAdapter() {
  const databaseConfig = resolveDatabaseConfig()

  return new PrismaMariaDb({
    host: databaseConfig.host,
    port: databaseConfig.port,
    user: databaseConfig.user,
    password: databaseConfig.password,
    database: databaseConfig.database,
    connectionLimit: 5,
    acquireTimeout: DATABASE_ACQUIRE_TIMEOUT_MS,
    connectTimeout: DATABASE_CONNECT_TIMEOUT_MS,
    socketTimeout: DATABASE_SOCKET_TIMEOUT_MS,
  })
}

function createPrismaClient() {
  return new PrismaClient({ adapter: createAdapter() })
}

function getPrismaClient() {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient()
  }

  return globalForPrisma.prisma
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property, receiver) {
    const client = getPrismaClient()
    const value = Reflect.get(client as object, property, receiver)

    return typeof value === "function" ? value.bind(client) : value
  },
})
