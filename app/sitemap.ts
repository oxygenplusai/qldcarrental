import type { MetadataRoute } from "next"
import { connection } from "next/server"
import { getLocationHref, locationPages } from "@/lib/locations"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"
import { getPublicBlogPosts } from "@/lib/services/blog"
import { getPublicCars } from "@/lib/services/cars"
import { FIXED_CAR_TYPES } from "@/lib/car-types"

export const revalidate = 300

const CHANGE_FREQUENCY = "weekly" as const

function absoluteUrl(path: string) {
  return new URL(path, resolveSiteOrigin()).toString()
}

function createEntry(path: string, priority: number, lastModified?: Date | string) {
  const entry: MetadataRoute.Sitemap[number] = {
    url: absoluteUrl(path),
    changeFrequency: CHANGE_FREQUENCY,
    priority,
  }

  if (lastModified) {
    entry.lastModified = lastModified
  }

  return entry
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()

  const routes = new Map<string, MetadataRoute.Sitemap[number]>()

  const addRoute = (entry: MetadataRoute.Sitemap[number]) => {
    routes.set(entry.url, entry)
  }

  addRoute(createEntry("/", 1.0))

  for (const path of [
    "/locations",
    "/car-rentals",
    "/rent-to-own",
    "/about",
    "/contact",
    "/faq",
    "/blog",
    "/privacy-policy",
    "/terms-and-conditions",
  ]) {
    addRoute(createEntry(path, path === "/locations" ? 0.8 : 0.7))
  }

  for (const location of locationPages) {
    addRoute(createEntry(getLocationHref(location.slug), 0.8))
  }

  for (const stateSlug of ["queensland"]) {
    addRoute(createEntry(`/rentals/${stateSlug}`, 0.8))
  }

  for (const citySlug of ["gold-coast", "brisbane"]) {
    for (const carType of FIXED_CAR_TYPES) {
      addRoute(createEntry(`/rentals/queensland/${citySlug}/${carType.slug}`, 0.7))
    }
  }

  try {
    const blogPosts = await getPublicBlogPosts()

    for (const post of blogPosts) {
      addRoute(createEntry(`/blog/${post.slug}`, 0.7, post.updatedAt))
    }
  } catch (error) {
    console.error("Failed to load blog posts for sitemap.", error)
  }

  try {
    const cars = await getPublicCars()

    for (const car of cars) {
      addRoute(createEntry(car.detailHref, 0.8, car.updatedAt))
    }
  } catch (error) {
    console.error("Failed to load car listings for sitemap.", error)
  }

  return Array.from(routes.values())
}
