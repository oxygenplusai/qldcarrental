'use client'

import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"
import type { BlogPostCardData } from "@/lib/types"

interface BlogCardProps {
  post: BlogPostCardData
}

function formatPublishedDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

export function BlogCard({ post }: BlogCardProps) {
  const ref = useScrollAnimation<HTMLElement>()
  
  return (
    <article ref={ref} className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition-transform hover:-translate-y-1 opacity-0">
      <Link href={`/blog/${post.slug}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={post.featuredImageUrl}
            alt={post.title}
            fill
            className="object-cover transition-transform duration-500 hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            loading="lazy"
          />
        </div>
      </Link>

      <div className="p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-car-yellow">
          {formatPublishedDate(post.publishedAt)}
        </p>
        <h3 className="mt-3 text-xl font-bold leading-tight text-gray-900">
          <Link href={`/blog/${post.slug}`} className="hover:text-car-yellow">
            {post.title}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-gray-600">{post.excerpt}</p>
        <Link
          href={`/blog/${post.slug}`}
          className="mt-5 inline-flex items-center font-medium text-car-yellow transition-colors hover:text-car-red"
        >
          <span className="sr-only">Read: </span>
          {post.title}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
      </div>
    </article>
  )
}
