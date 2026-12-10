"use client"

import type { FormEvent } from "react"
import { useState, useTransition } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { AdminBlogFormData } from "@/lib/types"
import { blogPostPayloadSchema } from "@/lib/validation/blog"

interface PostFormProps {
  initialData?: AdminBlogFormData | null
}

function createDefaultFormState(): AdminBlogFormData {
  return {
    id: "",
    slug: "",
    title: "",
    excerpt: "",
    content: "",
    featuredImage: null,
  }
}

export function PostForm({ initialData }: PostFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<AdminBlogFormData>(initialData ?? createDefaultFormState())
  const [isMediaDialogOpen, setIsMediaDialogOpen] = useState(false)

  const isEditing = Boolean(initialData)
  const endpoint = isEditing ? `/api/admin/posts/${initialData?.id}` : "/api/admin/posts"
  const method = isEditing ? "PUT" : "POST"

  function updateField<Key extends keyof AdminBlogFormData>(key: Key, value: AdminBlogFormData[Key]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!form.featuredImage) {
      setError("Select a featured image from the media library.")
      return
    }

    const validation = blogPostPayloadSchema.safeParse({
      title: form.title,
      slug: form.slug,
      featuredImageId: form.featuredImage.id,
      excerpt: form.excerpt,
      content: form.content,
    })

    if (!validation.success) {
      setError(validation.error.issues[0]?.message || "Please review the submitted data and try again.")
      return
    }

    startTransition(async () => {
      const payload = {
        title: form.title,
        slug: form.slug,
        featuredImageId: form.featuredImage?.id,
        excerpt: form.excerpt,
        content: form.content,
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null
        setError(data?.error || "Unable to save blog post.")
        return
      }

      router.push("/admin/posts")
      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Post Details</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-gray-700">Title</label>
            <Input value={form.title} onChange={(event) => updateField("title", event.target.value)} required />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-gray-700">Slug</label>
            <Input
              value={form.slug}
              onChange={(event) => updateField("slug", event.target.value)}
              placeholder="Leave blank to generate from title"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-gray-700">Excerpt</label>
            <Textarea
              value={form.excerpt}
              onChange={(event) => updateField("excerpt", event.target.value)}
              rows={4}
              required
            />
            <p className="text-xs text-gray-500">Minimum 10 characters.</p>
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-gray-700">Content</label>
            <Textarea
              value={form.content}
              onChange={(event) => updateField("content", event.target.value)}
              placeholder={"Write with Markdown:\n\n## Main section heading\n\nParagraph text here.\n\n### Smaller subheading\n\n- Bullet point\n- Bullet point\n\n![Image alt text](/media/library/image.webp)\n\n| Vehicle | Daily rate |\n| --- | --- |\n              | Hatchback | From $69 |\n\n[Link text](https://example.com)"}
              rows={14}
              required
            />
            <p className="text-xs text-gray-500">
              Minimum 30 characters. Markdown supported: <code>## Heading</code>, <code>### Subheading</code>, <code>- bullets</code>, <code>1. numbered lists</code>, <code>![alt](/media/library/image.webp)</code>, <code>[link text](https://example.com)</code>, and tables.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Featured Image</h2>
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" onClick={() => setIsMediaDialogOpen(true)}>
              Open Media Library
            </Button>
            <p className="text-sm text-gray-500">
              Upload a new image there or pick an existing one for this blog post.
            </p>
          </div>

          {form.featuredImage ? (
            <div className="max-w-md rounded-2xl border border-gray-200 p-4">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl">
                <Image
                  src={form.featuredImage.url}
                  alt={form.title || "Featured image"}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 400px"
                />
              </div>
              <p className="mt-3 text-sm text-gray-500">Current image: {form.featuredImage.fileName}</p>
            </div>
          ) : null}

          {!form.featuredImage ? (
            <p className="text-sm text-amber-700">No featured image selected yet.</p>
          ) : null}
        </div>
      </section>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <MediaLibraryDialog
        open={isMediaDialogOpen}
        onOpenChange={setIsMediaDialogOpen}
        mode="single"
        title="Choose Featured Image"
        description="Upload new media or select an existing image from the shared library."
        selectedImages={form.featuredImage ? [form.featuredImage] : []}
        confirmLabel="Use Featured Image"
        onConfirmSelection={(images) =>
          updateField("featuredImage", images[0] ?? null)
        }
      />

      <div className="flex items-center gap-3">
        <Button type="submit" className="bg-car-yellow text-white hover:bg-car-red" disabled={isPending}>
          {isPending ? "Saving..." : isEditing ? "Update Post" : "Create Post"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/posts")}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
