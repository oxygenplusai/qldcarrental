import type { Metadata } from "next"
import { connection } from "next/server"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { BlogPageClient } from "@/components/blog-page-client"
import { AnimatedSection } from "@/components/animated-section"
import { buildPageJsonLd, serializePageJsonLd } from "@/lib/seo/page-json-ld"
import { buildSocialMetadata } from "@/lib/seo/metadata"
import { getPublicBlogPosts } from "@/lib/services/blog"

export const revalidate = 300

const BLOG_PAGE_DESCRIPTION =
  "Car rental guides, road-trip tips, and Queensland travel advice powered by the admin dashboard."

export const metadata: Metadata = {
  title: "Queensland Car Rental Blog: Travel Tips & Guides",
  description: BLOG_PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    title: "Queensland Car Rental Blog: Travel Tips & Guides",
    description: BLOG_PAGE_DESCRIPTION,
    path: "/blog",
  }),
}

export default async function BlogPage() {
  await connection()

  let posts: Awaited<ReturnType<typeof getPublicBlogPosts>> = []

  try {
    posts = await getPublicBlogPosts()
  } catch (error) {
    console.error("Failed to load public blog posts.", error)
  }

  const pageSchema = buildPageJsonLd({
    name: "Queensland Car Rental Blog",
    path: "/blog",
    description: BLOG_PAGE_DESCRIPTION,
  })

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializePageJsonLd(pageSchema) }}
      />
      <Header />

      <AnimatedSection className="py-12 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4">
          <h1 className="text-center text-2xl font-black uppercase tracking-tight text-gray-900 sm:text-3xl md:text-4xl lg:text-5xl">
            Queensland Car Rental Blog: Travel Tips &amp; Guides
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-center text-sm text-gray-500 sm:text-base">
            {BLOG_PAGE_DESCRIPTION}
          </p>
          <BlogPageClient initialPosts={posts} />
        </div>
      </AnimatedSection>

      <Footer />
    </main>
  )
}
