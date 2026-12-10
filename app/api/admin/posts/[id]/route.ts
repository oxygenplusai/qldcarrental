import { revalidateTag } from "next/cache"
import { handleApiError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { PUBLIC_BLOG_TAG } from "@/lib/cache-tags"
import { deleteBlogPostRecord, updateBlogPostRecord } from "@/lib/services/blog"
import { blogPostPayloadSchema } from "@/lib/validation/blog"

export const runtime = "nodejs"

interface BlogPostRouteContext {
  params: Promise<{
    id: string
  }>
}

export async function PUT(request: Request, context: BlogPostRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    const payload = blogPostPayloadSchema.parse(await request.json())

    await updateBlogPostRecord(id, payload)

    revalidateTag(PUBLIC_BLOG_TAG, "max")
    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to update blog post.")
  }
}

export async function DELETE(_request: Request, context: BlogPostRouteContext) {
  try {
    await requireAdmin()
    const { id } = await context.params
    await deleteBlogPostRecord(id)

    revalidateTag(PUBLIC_BLOG_TAG, "max")
    return Response.json({ success: true })
  } catch (error) {
    return handleApiError(error, "Unable to delete blog post.")
  }
}
