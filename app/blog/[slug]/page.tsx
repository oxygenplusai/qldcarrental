import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { BlogCard } from "@/components/blog-card"
import { BlogMarkdownContent } from "@/components/blog-markdown-content"
import { buildBlogPostingJsonLd, serializeBlogJsonLd } from "@/lib/seo/blog-json-ld"
import { buildSocialMetadata } from "@/lib/seo/metadata"
import { getBlogPostBySlug, getRelatedBlogPosts } from "@/lib/services/blog"

export const revalidate = 300

interface BlogPostPageProps {
  params: Promise<{
    slug: string
  }>
}

function formatPublishedDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value))
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params

  try {
    const post = await getBlogPostBySlug(slug)

    if (!post) {
      return {}
    }

    return {
      title: post.title,
      description: post.excerpt,
      ...buildSocialMetadata({
        title: post.title,
        description: post.excerpt,
        path: `/blog/${post.slug}`,
        image: post.featuredImageUrl,
        type: "article",
      }),
    }
  } catch (error) {
    console.error(`Failed to load blog metadata for "${slug}".`, error)
    return {}
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  let post: Awaited<ReturnType<typeof getBlogPostBySlug>> = null
  let relatedPosts: Awaited<ReturnType<typeof getRelatedBlogPosts>> = []

  try {
    post = await getBlogPostBySlug(slug)

    if (post) {
      relatedPosts = await getRelatedBlogPosts(slug, 3)
    }
  } catch (error) {
    console.error(`Failed to load blog post "${slug}".`, error)
  }

  if (!post) {
    notFound()
  }

  const blogPostingSchema = buildBlogPostingJsonLd(post)

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeBlogJsonLd(blogPostingSchema) }}
      />
      <Header />

      <main className="py-12 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <Link
            href="/blog"
            className="inline-flex items-center text-sm font-medium text-car-yellow transition-colors hover:text-car-red"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to blog
          </Link>

          <article className="mx-auto mt-6 max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-car-yellow">
              {formatPublishedDate(post.publishedAt)}
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight text-gray-900 sm:text-5xl">
              {post.title}
            </h1>

            <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl">
              <Image
                src={post.featuredImageUrl}
                alt={post.title}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 1024px"
              />
            </div>

            <BlogMarkdownContent content={post.content} />
          </article>

          {relatedPosts.length > 0 ? (
            <section className="mt-16">
              <div className="mb-8">
                <h2 className="text-3xl font-black text-gray-900">Related Posts</h2>
                <p className="mt-2 text-sm text-gray-500">Continue reading helpful car hire guides from QLD Car Rental.</p>
              </div>
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {relatedPosts.map((relatedPost) => (
                  <BlogCard key={relatedPost.id} post={relatedPost} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  )
}
