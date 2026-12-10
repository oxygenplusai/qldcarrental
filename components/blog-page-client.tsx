"use client"

import useSWR from "swr"
import { BlogCard } from "@/components/blog-card"
import type { BlogPostCardData } from "@/lib/types"

const BLOG_ENDPOINT = "/api/public/blog"

interface BlogPageClientProps {
  initialPosts: BlogPostCardData[]
}

function BlogGridSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
          <div className="aspect-[16/10] animate-pulse bg-gray-200" />
          <div className="space-y-4 p-6">
            <div className="h-3 w-28 animate-pulse rounded bg-gray-100" />
            <div className="h-7 animate-pulse rounded bg-gray-200" />
            <div className="h-20 animate-pulse rounded bg-gray-100" />
            <div className="h-5 w-24 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function BlogPageClient({ initialPosts }: BlogPageClientProps) {
  const { data, error, isLoading, isValidating } = useSWR<{ posts: BlogPostCardData[] }>(BLOG_ENDPOINT, {
    fallbackData: { posts: initialPosts },
  })

  const posts = data?.posts ?? initialPosts

  if (isLoading && posts.length === 0) {
    return <BlogGridSkeleton />
  }

  if (posts.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-dashed border-gray-300 bg-gray-50 px-6 py-16 text-center">
        <p className="text-lg font-semibold text-gray-900">No blog posts published yet.</p>
        <p className="mt-2 text-sm text-gray-500">
          Create the first post from the admin dashboard to populate this page.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        {isValidating ? <span className="text-car-yellow">Refreshing posts...</span> : null}
        {error ? <span className="text-car-red">Live post sync is temporarily unavailable.</span> : null}
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {posts.map((post) => (
          <BlogCard key={post.id} post={post} />
        ))}
      </div>
    </>
  )
}
