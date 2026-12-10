import { MediaLibraryBrowser } from "@/components/admin/media-library-browser"

export default function AdminMediaPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-gray-900">Media Library</h2>
        <p className="mt-2 text-sm text-gray-500">
          Upload images once, reuse them across cars, blog posts, and brand logos, and delete only unused files.
        </p>
      </div>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <MediaLibraryBrowser mode="manage" />
      </section>
    </div>
  )
}
