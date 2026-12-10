import { loadEnvConfig } from "@next/env"
import { defineConfig } from "prisma/config"
import { resolveDatabaseConfig } from "./lib/database-config"

loadEnvConfig(process.cwd())

const hasDatabaseEnv =
  typeof process.env.DATABASE_URL !== "undefined" ||
  typeof process.env.DB_HOST !== "undefined" ||
  typeof process.env.DB_PORT !== "undefined" ||
  typeof process.env.DB_USER !== "undefined" ||
  typeof process.env.DB_PASSWORD !== "undefined" ||
  typeof process.env.DB_NAME !== "undefined"

const databaseUrl = hasDatabaseEnv ? resolveDatabaseConfig(process.env).url : null

export default defineConfig({
  schema: "prisma/schema.prisma",
  ...(databaseUrl
    ? {
        datasource: {
          url: databaseUrl,
        },
      }
    : {}),
})
