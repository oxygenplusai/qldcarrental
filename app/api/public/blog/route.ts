import { handleApiError } from "@/lib/api"
import { getPublicBlogPosts } from "@/lib/services/blog"

export const runtime = "nodejs"

const CACHE_CONTROL_HEADER = "public, max-age=60, s-maxage=300, stale-while-revalidate=86400"

export async function GET() {
  try {
    const posts = await getPublicBlogPosts()

    return Response.json(
      { posts },
      {
        headers: {
          "Cache-Control": CACHE_CONTROL_HEADER,
        },
      }
    )
  } catch (error) {
    return handleApiError(error, "Unable to load blog posts right now.")
  }
}
