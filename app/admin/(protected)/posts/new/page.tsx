import { PostForm } from "@/components/admin/post-form"

export default function AdminNewPostPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Create Blog Post</h2>
        <p className="mt-2 text-sm text-gray-500">Publish a new article with a featured image selected from the shared media library.</p>
      </div>

      <PostForm />
    </div>
  )
}
