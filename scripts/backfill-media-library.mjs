import { ImageKind, PrismaClient } from "@prisma/client"
import { PrismaMariaDb } from "@prisma/adapter-mariadb"
import nextEnv from "@next/env"

const { loadEnvConfig } = nextEnv
loadEnvConfig(process.cwd())

const databaseHost = process.env.DB_HOST
const databasePort = process.env.DB_PORT
const databaseUser = process.env.DB_USER
const databasePassword = process.env.DB_PASSWORD
const databaseName = process.env.DB_NAME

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
      console.error("Set DB_HOST, DB_USER, and DB_NAME before running media:backfill.")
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
    console.error("Set DATABASE_URL or DB_HOST/DB_USER/DB_NAME before running media:backfill.")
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

function inferMimeType(fileName) {
  const extension = fileName.split(".").pop()?.toLowerCase()

  switch (extension) {
    case "jpg":
    case "jpeg":
      return "image/jpeg"
    case "png":
      return "image/png"
    case "webp":
      return "image/webp"
    default:
      return "application/octet-stream"
  }
}

function inferKindFromUrl(url) {
  if (url.startsWith("/media/cars/")) {
    return ImageKind.LEGACY_CAR
  }

  if (url.startsWith("/media/blog/")) {
    return ImageKind.LEGACY_BLOG
  }

  if (url.startsWith("/media/brands/")) {
    return ImageKind.LEGACY_BRAND
  }

  return ImageKind.LIBRARY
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
    connectTimeout: 5_000,
    acquireTimeout: 5_000,
  }),
})

async function upsertImage(url, fileName) {
  return prisma.image.upsert({
    where: {
      fileName,
    },
    update: {
      url,
      mimeType: inferMimeType(fileName),
      kind: inferKindFromUrl(url),
    },
    create: {
      url,
      fileName,
      mimeType: inferMimeType(fileName),
      size: 0,
      kind: inferKindFromUrl(url),
    },
    select: {
      id: true,
    },
  })
}

async function backfillCarImages() {
  const rows = await prisma.carImage.findMany({
    where: {
      imageId: null,
    },
    select: {
      id: true,
      url: true,
      fileName: true,
    },
  })

  let count = 0

  for (const row of rows) {
    if (!row.url || !row.fileName) {
      continue
    }

    const image = await upsertImage(row.url, row.fileName)
    await prisma.carImage.update({
      where: {
        id: row.id,
      },
      data: {
        imageId: image.id,
      },
    })
    count += 1
  }

  return count
}

async function backfillBlogImages() {
  const rows = await prisma.blogPost.findMany({
    where: {
      featuredImageId: null,
    },
    select: {
      id: true,
      featuredImageUrl: true,
      featuredImageFileName: true,
    },
  })

  let count = 0

  for (const row of rows) {
    if (!row.featuredImageUrl || !row.featuredImageFileName) {
      continue
    }

    const image = await upsertImage(row.featuredImageUrl, row.featuredImageFileName)
    await prisma.blogPost.update({
      where: {
        id: row.id,
      },
      data: {
        featuredImageId: image.id,
      },
    })
    count += 1
  }

  return count
}

async function backfillBrandLogos() {
  const rows = await prisma.filterOption.findMany({
    where: {
      logoImageId: null,
      NOT: {
        logoUrl: null,
      },
    },
    select: {
      id: true,
      logoUrl: true,
      logoFileName: true,
    },
  })

  let count = 0

  for (const row of rows) {
    if (!row.logoUrl || !row.logoFileName) {
      continue
    }

    const image = await upsertImage(row.logoUrl, row.logoFileName)
    await prisma.filterOption.update({
      where: {
        id: row.id,
      },
      data: {
        logoImageId: image.id,
      },
    })
    count += 1
  }

  return count
}

async function main() {
  const carImages = await prisma.carImage.count({ where: { imageId: null } })
  const blogImages = await prisma.blogPost.count({ where: { featuredImageId: null } })
  const brandLogos = await prisma.filterOption.count({
    where: {
      logoImageId: null,
      NOT: {
        logoUrl: null,
      },
    },
  })

  console.log(`Pending car images: ${carImages}`)
  console.log(`Pending blog images: ${blogImages}`)
  console.log(`Pending brand logos: ${brandLogos}`)

  const filledCarImages = await backfillCarImages()
  const filledBlogImages = await backfillBlogImages()
  const filledBrandLogos = await backfillBrandLogos()

  console.log(`Backfilled car images: ${filledCarImages}`)
  console.log(`Backfilled blog images: ${filledBlogImages}`)
  console.log(`Backfilled brand logos: ${filledBrandLogos}`)
}

main()
  .catch((error) => {
    console.error("Unable to backfill media library.", error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
