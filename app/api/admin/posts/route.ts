import { revalidateTag } from "next/cache"
import { handleApiError, jsonError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_BLOG_TAG } from "@/lib/cache-tags"
import { createBlogPostRecord, listAdminBlogPosts } from "@/lib/services/blog"
import { blogPostPayloadSchema } from "@/lib/validation/blog"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const result = await listAdminBlogPosts({
      page: searchParams.get("page") ? Number(searchParams.get("page")) : undefined,
      pageSize: searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : undefined,
      search: searchParams.get("search") ?? undefined,
    })

    return Response.json({ posts: result.items, pagination: result.pagination })
  } catch (error) {
    return handleApiError(error, "Unable to load blog posts.")
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin()
    const payload = blogPostPayloadSchema.parse(await request.json())

    if (!payload.featuredImageId) {
      return jsonError("Select a featured image from the media library.", 400)
    }

    await createBlogPostRecord(payload)
    revalidateTag(PUBLIC_BLOG_TAG, "max")

    return Response.json({ success: true }, { status: 201 })
  } catch (error) {
    return handleApiError(error, "Unable to create blog post.")
  }
}
