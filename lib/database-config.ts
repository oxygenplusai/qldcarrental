export interface ResolvedDatabaseConfig {
  host: string
  port: number
  user: string
  password: string
  database: string
  url: string
}

function normalizeDatabaseHost(hostname: string) {
  return hostname === "localhost" || hostname === "::1" ? "127.0.0.1" : hostname
}

function encodeConnectionPart(value: string) {
  return encodeURIComponent(value)
}

function resolveDatabaseConfigFromParts(env: NodeJS.ProcessEnv): ResolvedDatabaseConfig {
  const host = env.DB_HOST
  const user = env.DB_USER
  const database = env.DB_NAME

  if (!host || !user || !database) {
    throw new Error("DB_HOST, DB_USER, and DB_NAME must be configured.")
  }

  const port = Number(env.DB_PORT || 3306)

  if (!Number.isFinite(port) || port <= 0) {
    throw new Error("DB_PORT must be a valid positive number.")
  }

  const password = env.DB_PASSWORD ?? ""
  const normalizedHost = normalizeDatabaseHost(host)

  return {
    host: normalizedHost,
    port,
    user,
    password,
    database,
    url: `mysql://${encodeConnectionPart(user)}:${encodeConnectionPart(password)}@${normalizedHost}:${port}/${database}`,
  }
}

function resolveDatabaseConfigFromUrl(databaseUrl: string): ResolvedDatabaseConfig {
  const url = new URL(databaseUrl)
  const host = normalizeDatabaseHost(url.hostname)
  const port = Number(url.port || 3306)

  return {
    host,
    port,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    url: `mysql://${encodeConnectionPart(decodeURIComponent(url.username))}:${encodeConnectionPart(
      decodeURIComponent(url.password)
    )}@${host}:${port}/${url.pathname.replace(/^\//, "")}`,
  }
}

export function resolveDatabaseConfig(env: NodeJS.ProcessEnv = process.env): ResolvedDatabaseConfig {
  const hasSplitConfig =
    typeof env.DB_HOST !== "undefined" ||
    typeof env.DB_PORT !== "undefined" ||
    typeof env.DB_USER !== "undefined" ||
    typeof env.DB_PASSWORD !== "undefined" ||
    typeof env.DB_NAME !== "undefined"

  if (hasSplitConfig) {
    return resolveDatabaseConfigFromParts(env)
  }

  if (env.DATABASE_URL) {
    return resolveDatabaseConfigFromUrl(env.DATABASE_URL)
  }

  throw new Error("DATABASE_URL or DB_HOST/DB_USER/DB_NAME are not configured.")
}
