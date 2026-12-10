import type { LocationFaq } from "@/lib/locations"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"
import { sanitizePlainText } from "@/lib/sanitize"

type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[]

interface JsonLdObject {
  [key: string]: JsonLdValue | undefined
}

function absoluteUrl(path: string) {
  return new URL(path, resolveSiteOrigin()).toString()
}

function serializeJsonLd(schema: JsonLdObject) {
  return JSON.stringify(schema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}

export function buildLocationsHubJsonLd(faqs: LocationFaq[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Locations",
            item: absoluteUrl("/locations"),
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: sanitizePlainText(faq.question),
          acceptedAnswer: {
            "@type": "Answer",
            text: sanitizePlainText(faq.answer),
          },
        })),
      },
    ],
  } satisfies JsonLdObject
}

export { serializeJsonLd as serializeLocationsJsonLd }
