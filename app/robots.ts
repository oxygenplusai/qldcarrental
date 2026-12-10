import type { MetadataRoute } from "next"

import { resolveSiteOrigin } from "@/lib/seo/site-origin"

export default function robots(): MetadataRoute.Robots {
  const siteOrigin = resolveSiteOrigin()

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/api/admin/",
        "/cart/",
        "/checkout/",
        "/*?s=",
        "/*?orderby=",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteOrigin).toString(),
  }
}
