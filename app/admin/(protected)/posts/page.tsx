import Link from "next/link"
import { DeletePostButton } from "@/components/admin/delete-post-button"
import { listAdminBlogPosts } from "@/lib/services/blog"

interface AdminPostsPageProps {
  searchParams?: Promise<{
    page?: string
  }>
}

function getPaginationHref(page: number) {
  return page <= 1 ? "/admin/posts" : `/admin/posts?page=${page}`
}

export default async function AdminPostsPage({ searchParams }: AdminPostsPageProps) {
  const resolvedSearchParams = (await searchParams) ?? {}
  const page = resolvedSearchParams.page ? Number(resolvedSearchParams.page) : 1
  const { items: posts, pagination } = await listAdminBlogPosts({ page })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-black text-gray-900">Blog Posts</h2>
          <p className="mt-2 text-sm text-gray-500">Add, edit, and delete blog content for the public site.</p>
        </div>
        <Link href="/admin/posts/new" className="inline-flex h-11 items-center justify-center rounded-xl bg-car-yellow px-5 text-sm font-semibold text-white hover:bg-car-red">
          Create Post
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr className="text-left text-sm font-semibold text-gray-600">
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
              {posts.map((post) => (
                <tr key={post.id}>
                  <td className="px-4 py-4">
                    <div className="font-semibold text-gray-900">{post.title}</div>
                    <div className="line-clamp-2 text-xs text-gray-500">{post.excerpt}</div>
                  </td>
                  <td className="px-4 py-4">{post.slug}</td>
                  <td className="px-4 py-4">{new Date(post.updatedAt).toLocaleDateString("en-AU")}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/posts/${post.id}/edit`}
                        className="inline-flex h-9 items-center rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </Link>
                      <DeletePostButton postId={post.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-gray-100 px-4 py-3 text-xs leading-relaxed text-gray-500">
          Showing {posts.length} of {pagination.totalItems} posts.
        </p>

        {posts.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-gray-500">No blog posts yet. Create your first post.</div>
        ) : null}

        {pagination.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-4 text-sm">
            <Link
              href={getPaginationHref(Math.max(1, pagination.page - 1))}
              className={`inline-flex h-9 items-center rounded-lg border px-3 ${
                pagination.hasPreviousPage
                  ? "border-gray-200 text-gray-700 hover:bg-gray-50"
                  : "pointer-events-none border-gray-100 text-gray-300"
              }`}
            >
              Previous
            </Link>
            <span className="text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <Link
              href={getPaginationHref(pagination.page + 1)}
              className={`inline-flex h-9 items-center rounded-lg border px-3 ${
                pagination.hasNextPage
                  ? "border-gray-200 text-gray-700 hover:bg-gray-50"
                  : "pointer-events-none border-gray-100 text-gray-300"
              }`}
            >
              Next
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  )
}
