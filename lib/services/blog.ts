import { unstable_cache } from "next/cache"
import { Prisma } from "@prisma/client"
import type { z } from "zod"
import { ApiError } from "@/lib/api"
import { PUBLIC_BLOG_TAG } from "@/lib/cache-tags"
import {
  DEFAULT_ADMIN_PAGE_SIZE,
  MAX_ADMIN_PAGE_SIZE,
  createPaginationMeta,
  resolvePagination,
} from "@/lib/pagination"
import { prisma } from "@/lib/prisma"
import { sanitizeLongFormText, sanitizePlainText } from "@/lib/sanitize"
import { getMediaImageById } from "@/lib/services/media"
import { normalizeMediaStorageUrl } from "@/lib/uploads"
import type {
  AdminBlogFormData,
  AdminBlogListItem,
  BlogPostCardData,
  BlogPostDetailData,
  PaginatedResult,
} from "@/lib/types"
import { blogPostPayloadSchema } from "@/lib/validation/blog"

const blogCardSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  featuredImageUrl: true,
  featuredImage: {
    select: {
      id: true,
      url: true,
      fileName: true,
      altText: true,
    },
  },
  publishedAt: true,
  updatedAt: true,
} satisfies Prisma.BlogPostSelect

const blogDetailSelect = {
  ...blogCardSelect,
  content: true,
  updatedAt: true,
} satisfies Prisma.BlogPostSelect

type BlogPostCardRecord = Prisma.BlogPostGetPayload<{
  select: typeof blogCardSelect
}>

type AdminListQuery = {
  page?: number
  pageSize?: number
  search?: string
}

function buildAdminBlogWhere(search?: string): Prisma.BlogPostWhereInput {
  const normalizedSearch = search?.trim()

  if (!normalizedSearch) {
    return {}
  }

  return {
    OR: [
      {
        title: {
          contains: normalizedSearch,
        },
      },
      {
        slug: {
          contains: normalizedSearch,
        },
      },
      {
        excerpt: {
          contains: normalizedSearch,
        },
      },
    ],
  }
}

function mapBlogPostToCardData(post: BlogPostCardRecord): BlogPostCardData {
  return {
    id: post.id,
    slug: post.slug,
    title: sanitizePlainText(post.title),
    excerpt: sanitizePlainText(post.excerpt),
    featuredImageUrl: post.featuredImage?.url ?? post.featuredImageUrl,
    publishedAt: post.publishedAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  }
}

const getCachedLatestBlogPosts = unstable_cache(
  async (limit: number) => {
    const posts = await prisma.blogPost.findMany({
      select: blogCardSelect,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: limit,
    })

    return posts.map(mapBlogPostToCardData)
  },
  ["latest-blog-posts"],
  { revalidate: 300, tags: [PUBLIC_BLOG_TAG] }
)

const getCachedPublicBlogPosts = unstable_cache(
  async () => {
    const posts = await prisma.blogPost.findMany({
      select: blogCardSelect,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    })

    return posts.map(mapBlogPostToCardData)
  },
  ["public-blog-posts"],
  { revalidate: 300, tags: [PUBLIC_BLOG_TAG] }
)

const getCachedRelatedBlogPosts = unstable_cache(
  async (slug: string, limit: number) => {
    const posts = await prisma.blogPost.findMany({
      where: {
        slug: {
          not: slug,
        },
      },
      select: blogCardSelect,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: limit,
    })

    return posts.map(mapBlogPostToCardData)
  },
  ["related-blog-posts"],
  { revalidate: 300, tags: [PUBLIC_BLOG_TAG] }
)

const getCachedBlogPostBySlug = unstable_cache(
  async (slug: string) => {
    const post = await prisma.blogPost.findUnique({
      where: { slug },
      select: blogDetailSelect,
    })

    if (!post) {
      return null
    }

    return {
      ...mapBlogPostToCardData(post),
      content: sanitizeLongFormText(post.content),
      updatedAt: post.updatedAt.toISOString(),
    } satisfies BlogPostDetailData
  },
  ["blog-post-by-slug"],
  { revalidate: 300, tags: [PUBLIC_BLOG_TAG] }
)

export async function getLatestBlogPosts(limit = 3): Promise<BlogPostCardData[]> {
  return getCachedLatestBlogPosts(limit)
}

export async function getPublicBlogPosts(): Promise<BlogPostCardData[]> {
  return getCachedPublicBlogPosts()
}

export async function getRelatedBlogPosts(slug: string, limit = 3): Promise<BlogPostCardData[]> {
  return getCachedRelatedBlogPosts(slug, limit)
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostDetailData | null> {
  return getCachedBlogPostBySlug(slug)
}

export async function listAdminBlogPosts(query: AdminListQuery = {}): Promise<PaginatedResult<AdminBlogListItem>> {
  const { page, pageSize, skip, take } = resolvePagination(query.page, query.pageSize, {
    pageSize: DEFAULT_ADMIN_PAGE_SIZE,
    maxPageSize: MAX_ADMIN_PAGE_SIZE,
  })
  const where = buildAdminBlogWhere(query.search)
  const [posts, totalItems] = await prisma.$transaction([
    prisma.blogPost.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        featuredImageUrl: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      skip,
      take,
    }),
    prisma.blogPost.count({ where }),
  ])

  return {
    items: posts.map<AdminBlogListItem>((post) => ({
      id: post.id,
      slug: post.slug,
      title: sanitizePlainText(post.title),
      excerpt: sanitizePlainText(post.excerpt),
      featuredImageUrl: post.featuredImageUrl,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
    })),
    pagination: createPaginationMeta(page, pageSize, totalItems),
  }
}

export async function getAdminBlogFormData(postId: string): Promise<AdminBlogFormData | null> {
  const post = await prisma.blogPost.findUnique({
    where: { id: postId },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      content: true,
      featuredImageId: true,
      featuredImage: {
        select: {
          id: true,
          url: true,
          fileName: true,
          altText: true,
        },
      },
      featuredImageUrl: true,
      featuredImageFileName: true,
    },
  })

  if (!post) {
    return null
  }

  return {
    id: post.id,
    slug: post.slug,
    title: sanitizePlainText(post.title),
    excerpt: sanitizePlainText(post.excerpt),
    content: sanitizeLongFormText(post.content),
    featuredImage:
      post.featuredImage || post.featuredImageUrl
        ? {
            id: post.featuredImage?.id ?? post.featuredImageId ?? "",
            url: post.featuredImage?.url ?? post.featuredImageUrl,
            fileName: post.featuredImage?.fileName ?? post.featuredImageFileName,
            altText: post.featuredImage?.altText
              ? sanitizePlainText(post.featuredImage.altText)
              : null,
          }
        : null,
  } satisfies AdminBlogFormData
}

export async function createBlogPostRecord(input: z.infer<typeof blogPostPayloadSchema>) {
  const featuredImage = await getMediaImageById(input.featuredImageId)

  if (!featuredImage) {
    throw new ApiError("The selected featured image could not be found.", 400)
  }

  try {
    return await prisma.blogPost.create({
      data: {
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        content: input.content,
        featuredImageId: featuredImage.id,
        featuredImageUrl: normalizeMediaStorageUrl(featuredImage.url),
        featuredImageFileName: featuredImage.fileName,
      },
      select: {
        id: true,
        slug: true,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError("A blog post with this slug already exists.", 409)
    }

    throw error
  }
}

export async function updateBlogPostRecord(
  postId: string,
  input: z.infer<typeof blogPostPayloadSchema>
) {
  const existingPost = await prisma.blogPost.findUnique({
    where: { id: postId },
    select: { id: true },
  })

  if (!existingPost) {
    throw new ApiError("Blog post not found.", 404)
  }

  const featuredImage = await getMediaImageById(input.featuredImageId)

  if (!featuredImage) {
    throw new ApiError("The selected featured image could not be found.", 400)
  }

  try {
    return await prisma.blogPost.update({
      where: { id: postId },
      data: {
        slug: input.slug,
        title: input.title,
        excerpt: input.excerpt,
        content: input.content,
        featuredImageId: featuredImage.id,
        featuredImageUrl: normalizeMediaStorageUrl(featuredImage.url),
        featuredImageFileName: featuredImage.fileName,
      },
      select: {
        id: true,
        slug: true,
      },
    })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError("A blog post with this slug already exists.", 409)
    }

    throw error
  }
}

export async function deleteBlogPostRecord(postId: string) {
  const post = await prisma.blogPost.findUnique({
    where: { id: postId },
    select: { id: true },
  })

  if (!post) {
    throw new ApiError("Blog post not found.", 404)
  }

  await prisma.blogPost.delete({
    where: { id: postId },
  })
}
