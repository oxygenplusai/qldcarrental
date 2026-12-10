import { mkdir, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import { ApiError } from "@/lib/api"
import { slugify } from "@/lib/slug"

const APP_DIRECTORY = path.join(/*turbopackIgnore: true*/ process.cwd())
const PUBLIC_DIRECTORY = path.join(APP_DIRECTORY, "public")
const APP_STORAGE_DIRECTORY = path.join(APP_DIRECTORY, ".storage")
const HOSTINGER_DOMAIN_STORAGE_DIRECTORY = resolveHostingerDomainStorageDirectory()
const DEFAULT_STORAGE_DIRECTORY =
  process.env.NODE_ENV === "production"
    ? HOSTINGER_DOMAIN_STORAGE_DIRECTORY ?? path.join(APP_DIRECTORY, "..", ".storage")
    : APP_STORAGE_DIRECTORY
const STORAGE_DIRECTORY = resolveStorageDirectory()
const UPLOADS_DIRECTORY = path.join(STORAGE_DIRECTORY, "uploads")
const APP_UPLOADS_DIRECTORY = path.join(APP_STORAGE_DIRECTORY, "uploads")
const HOSTINGER_DOMAIN_UPLOADS_DIRECTORY = HOSTINGER_DOMAIN_STORAGE_DIRECTORY
  ? path.join(HOSTINGER_DOMAIN_STORAGE_DIRECTORY, "uploads")
  : null
const MAX_FILE_SIZE = 2 * 1024 * 1024
const MAX_IMAGE_WIDTH = 4000
const MAX_IMAGE_HEIGHT = 4000
const MAX_INPUT_PIXELS = MAX_IMAGE_WIDTH * MAX_IMAGE_HEIGHT
const OUTPUT_IMAGE_EXTENSION = "webp"
const OUTPUT_IMAGE_MIME_TYPE = "image/webp"
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"])
const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}

const LIBRARY_UPLOAD_DIRECTORY = path.join(UPLOADS_DIRECTORY, "library")
const CAR_UPLOAD_DIRECTORY = path.join(UPLOADS_DIRECTORY, "cars")
const BLOG_UPLOAD_DIRECTORY = path.join(UPLOADS_DIRECTORY, "blog")
const BRAND_UPLOAD_DIRECTORY = path.join(UPLOADS_DIRECTORY, "brands")
const HOSTINGER_DOMAIN_LIBRARY_UPLOAD_DIRECTORY = HOSTINGER_DOMAIN_UPLOADS_DIRECTORY
  ? path.join(HOSTINGER_DOMAIN_UPLOADS_DIRECTORY, "library")
  : null
const HOSTINGER_DOMAIN_CAR_UPLOAD_DIRECTORY = HOSTINGER_DOMAIN_UPLOADS_DIRECTORY
  ? path.join(HOSTINGER_DOMAIN_UPLOADS_DIRECTORY, "cars")
  : null
const HOSTINGER_DOMAIN_BLOG_UPLOAD_DIRECTORY = HOSTINGER_DOMAIN_UPLOADS_DIRECTORY
  ? path.join(HOSTINGER_DOMAIN_UPLOADS_DIRECTORY, "blog")
  : null
const HOSTINGER_DOMAIN_BRAND_UPLOAD_DIRECTORY = HOSTINGER_DOMAIN_UPLOADS_DIRECTORY
  ? path.join(HOSTINGER_DOMAIN_UPLOADS_DIRECTORY, "brands")
  : null
const PREVIOUS_LIBRARY_UPLOAD_DIRECTORY = path.join(APP_UPLOADS_DIRECTORY, "library")
const PREVIOUS_CAR_UPLOAD_DIRECTORY = path.join(APP_UPLOADS_DIRECTORY, "cars")
const PREVIOUS_BLOG_UPLOAD_DIRECTORY = path.join(APP_UPLOADS_DIRECTORY, "blog")
const PREVIOUS_BRAND_UPLOAD_DIRECTORY = path.join(APP_UPLOADS_DIRECTORY, "brands")
const LEGACY_CAR_UPLOAD_DIRECTORY = path.join(PUBLIC_DIRECTORY, "uploads", "cars")
const LEGACY_BLOG_UPLOAD_DIRECTORY = path.join(PUBLIC_DIRECTORY, "uploads", "blog")
const LEGACY_BRAND_UPLOAD_DIRECTORY = path.join(PUBLIC_DIRECTORY, "uploads", "brands")

const UPLOAD_KIND_CONFIG = {
  library: {
    directory: LIBRARY_UPLOAD_DIRECTORY,
    routePrefix: "/media/library",
    fallbackDirectories: compactPaths([
      HOSTINGER_DOMAIN_LIBRARY_UPLOAD_DIRECTORY,
      PREVIOUS_LIBRARY_UPLOAD_DIRECTORY,
    ]),
  },
  cars: {
    directory: CAR_UPLOAD_DIRECTORY,
    routePrefix: "/media/cars",
    fallbackDirectories: compactPaths([
      HOSTINGER_DOMAIN_CAR_UPLOAD_DIRECTORY,
      PREVIOUS_CAR_UPLOAD_DIRECTORY,
      LEGACY_CAR_UPLOAD_DIRECTORY,
    ]),
  },
  blog: {
    directory: BLOG_UPLOAD_DIRECTORY,
    routePrefix: "/media/blog",
    fallbackDirectories: compactPaths([
      HOSTINGER_DOMAIN_BLOG_UPLOAD_DIRECTORY,
      PREVIOUS_BLOG_UPLOAD_DIRECTORY,
      LEGACY_BLOG_UPLOAD_DIRECTORY,
    ]),
  },
  brands: {
    directory: BRAND_UPLOAD_DIRECTORY,
    routePrefix: "/media/brands",
    fallbackDirectories: compactPaths([
      HOSTINGER_DOMAIN_BRAND_UPLOAD_DIRECTORY,
      PREVIOUS_BRAND_UPLOAD_DIRECTORY,
      LEGACY_BRAND_UPLOAD_DIRECTORY,
    ]),
  },
} as const

export type UploadKind = keyof typeof UPLOAD_KIND_CONFIG

export interface StoredImageFile {
  url: string
  fileName: string
  mimeType: string
  size: number
}

export interface StoredImage extends StoredImageFile {
  sortOrder: number
}

function resolveStorageDirectory() {
  const configuredStorageDirectory = process.env.UPLOAD_STORAGE_DIR?.trim()

  if (!configuredStorageDirectory) {
    return DEFAULT_STORAGE_DIRECTORY
  }

  return path.isAbsolute(configuredStorageDirectory)
    ? configuredStorageDirectory
    : path.join(/*turbopackIgnore: true*/ APP_DIRECTORY, configuredStorageDirectory)
}

function resolveHostingerDomainStorageDirectory() {
  const resolvedAppDirectory = path.resolve(APP_DIRECTORY)
  const segments = resolvedAppDirectory.split(path.sep)
  const hbuildsIndex = segments.lastIndexOf("hbuilds")

  if (hbuildsIndex <= 0 || segments[hbuildsIndex + 1] !== "versions") {
    return null
  }

  const domainDirectory = segments.slice(0, hbuildsIndex).join(path.sep)

  if (!domainDirectory) {
    return null
  }

  return path.join(domainDirectory, ".storage")
}

function compactPaths(paths: ReadonlyArray<string | null | undefined>) {
  return paths.filter((candidate): candidate is string => Boolean(candidate))
}

function uniquePaths(paths: readonly string[]) {
  const seen = new Set<string>()

  return paths.filter((candidate) => {
    const resolved = path.resolve(candidate)

    if (seen.has(resolved)) {
      return false
    }

    seen.add(resolved)
    return true
  })
}

function detectImageExtension(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg"
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png"
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp"
  }

  return null
}

function getMimeTypeForExtension(extension: string) {
  switch (extension) {
    case "jpg":
      return "image/jpeg"
    case "png":
      return "image/png"
    case "webp":
      return "image/webp"
    default:
      return "application/octet-stream"
  }
}

function normalizeExtension(extension: string) {
  return extension.toLowerCase() === "jpeg" ? "jpg" : extension.toLowerCase()
}

function isSafeStoredFileName(fileName: string) {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(fileName)
}

function resolveStoredFilePath(uploadDirectory: string, fileName: string) {
  if (!isSafeStoredFileName(fileName)) {
    throw new ApiError("Invalid file reference.", 400)
  }

  const normalizedFileName = path.basename(fileName)

  if (normalizedFileName !== fileName) {
    throw new ApiError("Invalid file reference.", 400)
  }

  const extension = path.extname(normalizedFileName).toLowerCase()

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new ApiError("Invalid file reference.", 400)
  }

  const resolvedDirectory = path.resolve(uploadDirectory)
  const resolvedPath = path.resolve(uploadDirectory, normalizedFileName)

  if (resolvedPath !== path.join(resolvedDirectory, normalizedFileName)) {
    throw new ApiError("Invalid file reference.", 400)
  }

  return resolvedPath
}

async function normalizeImageBuffer(buffer: Buffer) {
  const image = sharp(buffer, {
    failOn: "error",
    limitInputPixels: MAX_INPUT_PIXELS,
  })

  const metadata = await image.metadata()

  if (!metadata.width || !metadata.height) {
    throw new ApiError("Unable to read image dimensions.", 400)
  }

  if (metadata.width > MAX_IMAGE_WIDTH || metadata.height > MAX_IMAGE_HEIGHT) {
    throw new ApiError(
      `Images must be ${MAX_IMAGE_WIDTH}px by ${MAX_IMAGE_HEIGHT}px or smaller.`,
      400
    )
  }

  return image.rotate().webp({ quality: 86, effort: 5 }).toBuffer()
}

async function validateAndReadImage(file: File) {
  if (file.size > MAX_FILE_SIZE) {
    throw new ApiError("Each image must be 2MB or smaller.", 400)
  }

  const originalExtension = path.extname(file.name).toLowerCase()

  if (!ALLOWED_EXTENSIONS.has(originalExtension)) {
    throw new ApiError("Only JPG, PNG, and WEBP images are allowed.", 400)
  }

  if (file.type && !MIME_TO_EXTENSION[file.type]) {
    throw new ApiError("Only JPG, PNG, and WEBP images are allowed.", 400)
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const extension = detectImageExtension(buffer)

  if (!extension) {
    throw new ApiError("Only valid JPG, PNG, and WEBP images are allowed.", 400)
  }

  const normalizedBuffer = await normalizeImageBuffer(buffer)

  return {
    buffer: normalizedBuffer,
    extension: OUTPUT_IMAGE_EXTENSION,
    mimeType: OUTPUT_IMAGE_MIME_TYPE,
    size: normalizedBuffer.length,
  }
}

function createStoredFileName(baseName: string, extension: string) {
  return `${baseName}-${crypto.randomUUID()}.${extension}`
}

async function saveImageFile(file: File, baseName: string, kind: UploadKind) {
  const config = UPLOAD_KIND_CONFIG[kind]
  await mkdir(config.directory, { recursive: true })
  const { buffer, extension, mimeType, size } = await validateAndReadImage(file)
  let fileName = createStoredFileName(baseName, extension)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const filePath = resolveStoredFilePath(config.directory, fileName)

    try {
      await writeFile(filePath, buffer, { flag: "wx" })
      return {
        url: `${config.routePrefix}/${fileName}`,
        fileName,
        mimeType,
        size,
      } satisfies StoredImageFile
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "EEXIST"
      ) {
        fileName = createStoredFileName(baseName, extension)
        continue
      }

      throw error
    }
  }

  throw new ApiError("Unable to create a unique file name for the upload.", 500)
}

async function deleteStoredImages(
  fileNames: string[],
  uploadDirectory: string,
  fallbackUploadDirectories: readonly string[] = []
) {
  await Promise.all(
    fileNames.map(async (fileName) => {
      if (!fileName) {
        return
      }

      for (const directory of uniquePaths([uploadDirectory, ...fallbackUploadDirectories])) {
        try {
          const filePath = resolveStoredFilePath(directory, fileName)
          await unlink(filePath)
          return
        } catch (error) {
          if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "ENOENT"
          ) {
            continue
          }

          throw error
        }
      }
    })
  )
}

function getUploadKindFromUrl(url: string): UploadKind | null {
  for (const [kind, config] of Object.entries(UPLOAD_KIND_CONFIG) as Array<[UploadKind, (typeof UPLOAD_KIND_CONFIG)[UploadKind]]>) {
    if (url.startsWith(`${config.routePrefix}/`)) {
      return kind
    }
  }

  return null
}

export function normalizeMediaStorageUrl(url: string) {
  if (!url) {
    return url
  }

  if (url.startsWith("/media/") || url.startsWith("/uploads/")) {
    return url
  }

  const candidateUrl = url.startsWith("//") ? `https:${url}` : url

  try {
    const parsedUrl = new URL(candidateUrl)
    const pathname = parsedUrl.pathname

    if (!pathname.startsWith("/media/") && !pathname.startsWith("/uploads/")) {
      return url
    }

    return `${pathname}${parsedUrl.search}${parsedUrl.hash}`
  } catch {
    return url
  }
}

export async function saveMediaLibraryImage(file: File, baseName: string) {
  return saveImageFile(file, baseName, "library")
}

export async function deleteStoredImageFileByUrl(url?: string | null, fileName?: string | null) {
  if (!url || !fileName) {
    return
  }

  const kind = getUploadKindFromUrl(url)

  if (!kind) {
    return
  }

  const config = UPLOAD_KIND_CONFIG[kind]
  await deleteStoredImages(
    [fileName],
    config.directory,
    config.fallbackDirectories
  )
}

export async function saveCarImages(files: File[], carName: string) {
  if (files.length === 0) {
    return []
  }

  const baseName = slugify(carName) || "car"
  const savedImages: StoredImage[] = []

  for (const [index, file] of files.entries()) {
    const storedImage = await saveImageFile(file, baseName, "cars")

    savedImages.push({
      ...storedImage,
      sortOrder: index,
    })
  }

  return savedImages
}

export async function saveBlogFeaturedImage(file: File, postTitle: string) {
  const baseName = slugify(postTitle) || "blog-post"
  return saveImageFile(file, baseName, "blog")
}

export async function saveBrandLogoImage(file: File, brandName: string) {
  const baseName = slugify(brandName) || "brand"
  return saveImageFile(file, baseName, "brands")
}

export async function deleteCarImages(fileNames: string[]) {
  const config = UPLOAD_KIND_CONFIG.cars
  await deleteStoredImages(fileNames, config.directory, config.fallbackDirectories)
}

export async function deleteBlogFeaturedImage(fileName?: string | null) {
  if (!fileName) {
    return
  }

  const config = UPLOAD_KIND_CONFIG.blog
  await deleteStoredImages([fileName], config.directory, config.fallbackDirectories)
}

export async function deleteBrandLogoImage(fileName?: string | null) {
  if (!fileName) {
    return
  }

  const config = UPLOAD_KIND_CONFIG.brands
  await deleteStoredImages([fileName], config.directory, config.fallbackDirectories)
}

export function isUploadKind(value: string): value is UploadKind {
  return value in UPLOAD_KIND_CONFIG
}

export function getUploadDirectory(kind: UploadKind) {
  return UPLOAD_KIND_CONFIG[kind].directory
}

export function getUploadRoutePrefix(kind: UploadKind) {
  return UPLOAD_KIND_CONFIG[kind].routePrefix
}

export function getStoredUploadPath(kind: UploadKind, fileName: string) {
  return resolveStoredFilePath(getUploadDirectory(kind), fileName)
}

export function getStoredUploadPathCandidates(kind: UploadKind, fileName: string) {
  const config = UPLOAD_KIND_CONFIG[kind]

  return uniquePaths([config.directory, ...config.fallbackDirectories]).map((directory) =>
    resolveStoredFilePath(directory, fileName)
  )
}

export function getUploadStorageDebugInfo() {
  return {
    nodeEnv: process.env.NODE_ENV ?? null,
    cwd: APP_DIRECTORY,
    uploadStorageDirEnv: process.env.UPLOAD_STORAGE_DIR ?? null,
    defaultStorageDirectory: DEFAULT_STORAGE_DIRECTORY,
    resolvedStorageDirectory: STORAGE_DIRECTORY,
    appStorageDirectory: APP_STORAGE_DIRECTORY,
    hostingerDomainStorageDirectory: HOSTINGER_DOMAIN_STORAGE_DIRECTORY,
  }
}

export function getUploadMimeType(fileName: string) {
  const extension = normalizeExtension(path.extname(fileName).slice(1))

  if (!extension || !["jpg", "png", "webp"].includes(extension)) {
    throw new ApiError("Invalid file reference.", 400)
  }

  return getMimeTypeForExtension(extension)
}
