import { notFound } from "next/navigation"
import { PostForm } from "@/components/admin/post-form"
import { getAdminBlogFormData } from "@/lib/services/blog"

interface AdminEditPostPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function AdminEditPostPage({ params }: AdminEditPostPageProps) {
  const { id } = await params
  const initialData = await getAdminBlogFormData(id)

  if (!initialData) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Edit Blog Post</h2>
        <p className="mt-2 text-sm text-gray-500">Update copy, slug, and replace the featured image if needed.</p>
      </div>

      <PostForm initialData={initialData} />
    </div>
  )
}
