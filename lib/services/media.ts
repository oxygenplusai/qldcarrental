import { ImageKind, Prisma } from "@prisma/client"
import type { z } from "zod"
import { ApiError } from "@/lib/api"
import {
  DEFAULT_ADMIN_PAGE_SIZE,
  MAX_ADMIN_PAGE_SIZE,
  createPaginationMeta,
  resolvePagination,
} from "@/lib/pagination"
import { prisma } from "@/lib/prisma"
import { sanitizePlainText } from "@/lib/sanitize"
import type { AdminMediaItem, MediaImageData, PaginatedResult } from "@/lib/types"
import { normalizeMediaStorageUrl, type StoredImageFile } from "@/lib/uploads"
import { mediaUploadPayloadSchema } from "@/lib/validation/media"

type AdminListQuery = {
  page?: number
  pageSize?: number
  search?: string
}

const mediaSelect = {
  id: true,
  url: true,
  fileName: true,
  mimeType: true,
  size: true,
  altText: true,
  createdAt: true,
  _count: {
    select: {
      carImages: true,
      blogPosts: true,
      brandOptions: true,
      heroSettings: true,
    },
  },
} satisfies Prisma.ImageSelect

type MediaRecord = Prisma.ImageGetPayload<{
  select: typeof mediaSelect
}>

function mapMediaImage(record: Pick<MediaRecord, "id" | "url" | "fileName" | "altText">): MediaImageData {
  return {
    id: record.id,
    url: record.url,
    fileName: record.fileName,
    altText: record.altText ? sanitizePlainText(record.altText) : null,
  }
}

function mapAdminMediaItem(record: MediaRecord): AdminMediaItem {
  const usage = {
    cars: record._count.carImages,
    blogPosts: record._count.blogPosts,
    brandLogos: record._count.brandOptions,
    settings: record._count.heroSettings,
  }

  return {
    ...mapMediaImage(record),
    mimeType: record.mimeType,
    size: record.size,
    createdAt: record.createdAt.toISOString(),
    usage: {
      ...usage,
      total: usage.cars + usage.blogPosts + usage.brandLogos + usage.settings,
    },
  }
}

function buildAdminMediaWhere(search?: string): Prisma.ImageWhereInput {
  const normalizedSearch = search?.trim()

  if (!normalizedSearch) {
    return {}
  }

  return {
    OR: [
      {
        fileName: {
          contains: normalizedSearch,
        },
      },
      {
        altText: {
          contains: normalizedSearch,
        },
      },
    ],
  }
}

export async function listAdminMedia(query: AdminListQuery = {}): Promise<PaginatedResult<AdminMediaItem>> {
  const { page, pageSize, skip, take } = resolvePagination(query.page, query.pageSize, {
    pageSize: DEFAULT_ADMIN_PAGE_SIZE,
    maxPageSize: MAX_ADMIN_PAGE_SIZE,
  })
  const where = buildAdminMediaWhere(query.search)
  const [images, totalItems] = await prisma.$transaction([
    prisma.image.findMany({
      where,
      select: mediaSelect,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take,
    }),
    prisma.image.count({ where }),
  ])

  return {
    items: images.map(mapAdminMediaItem),
    pagination: createPaginationMeta(page, pageSize, totalItems),
  }
}

export async function createMediaImageRecord(
  image: StoredImageFile,
  input: z.infer<typeof mediaUploadPayloadSchema>,
  kind: ImageKind = ImageKind.LIBRARY
) {
  const record = await prisma.image.create({
    data: {
      url: normalizeMediaStorageUrl(image.url),
      fileName: image.fileName,
      mimeType: image.mimeType,
      size: image.size,
      altText: input.altText,
      kind,
    },
    select: {
      id: true,
      url: true,
      fileName: true,
      mimeType: true,
      size: true,
      altText: true,
      createdAt: true,
    },
  })

  return {
    ...mapMediaImage(record),
    mimeType: record.mimeType,
    size: record.size,
    createdAt: record.createdAt.toISOString(),
    usage: {
      cars: 0,
      blogPosts: 0,
      brandLogos: 0,
      settings: 0,
      total: 0,
    },
  } satisfies AdminMediaItem
}

export async function resolveMediaImages(imageIds: string[]): Promise<MediaImageData[]> {
  if (imageIds.length === 0) {
    return []
  }

  const uniqueImageIds = Array.from(new Set(imageIds))
  const images = await prisma.image.findMany({
    where: {
      id: {
        in: uniqueImageIds,
      },
    },
    select: {
      id: true,
      url: true,
      fileName: true,
      altText: true,
    },
  })

  if (images.length !== uniqueImageIds.length) {
    throw new ApiError("One or more selected media items could not be found.", 400)
  }

  const imageMap = new Map(images.map((image) => [image.id, mapMediaImage(image)]))

  return uniqueImageIds.map((imageId) => {
    const image = imageMap.get(imageId)

    if (!image) {
      throw new ApiError("One or more selected media items could not be found.", 400)
    }

    return image
  })
}

export async function getMediaImageById(imageId: string): Promise<MediaImageData | null> {
  const image = await prisma.image.findUnique({
    where: { id: imageId },
    select: {
      id: true,
      url: true,
      fileName: true,
      altText: true,
    },
  })

  return image ? mapMediaImage(image) : null
}

export async function deleteMediaImageRecord(imageId: string) {
  const image = await prisma.image.findUnique({
    where: {
      id: imageId,
    },
    select: mediaSelect,
  })

  if (!image) {
    throw new ApiError("Media item not found.", 404)
  }

  if (
    image._count.carImages > 0 ||
    image._count.blogPosts > 0 ||
    image._count.brandOptions > 0 ||
    image._count.heroSettings > 0
  ) {
    throw new ApiError("This media item is currently in use and cannot be deleted.", 409)
  }

  await prisma.image.delete({
    where: {
      id: imageId,
    },
  })

  return mapAdminMediaItem(image)
}
