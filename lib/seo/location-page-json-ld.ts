import type { LocationPageConfig } from "@/lib/locations"
import {
  broadbeachContent,
  burleighHeadsContent,
  coolangattaContent,
  goldCoastAirportContent,
  goldCoastContent,
  southportContent,
  surfersParadiseContent,
} from "@/lib/location-pages/content"
import { getLocationHref, getLocationsHubHref } from "@/lib/locations"
import { resolveSiteOrigin } from "@/lib/seo/site-origin"
import { sanitizePlainText } from "@/lib/sanitize"

type JsonLdValue = string | number | boolean | JsonLdObject | JsonLdValue[]

interface JsonLdObject {
  [key: string]: JsonLdValue | undefined
}

function absoluteUrl(path: string) {
  return new URL(path, resolveSiteOrigin()).toString()
}

export function buildLocationPageJsonLd(location: LocationPageConfig): JsonLdObject {
  const pageUrl = absoluteUrl(getLocationHref(location.slug))

  if (location.slug === "car-hire-gold-coast") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          description: "Local Gold Coast car hire from $69/day. No airport surcharges. Economy to 7-seater vehicles.",
          areaServed: [
            { "@type": "City", name: "Gold Coast" },
            { "@type": "City", name: "Surfers Paradise" },
            { "@type": "City", name: "Broadbeach" },
          ],
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Gold Coast",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: goldCoastContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  if (location.slug === "car-hire-gold-coast-airport") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental - Gold Coast Airport",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          description:
            "Car hire near Gold Coast Airport (OOL). No terminal surcharges. Collect from Arundel or arrange hotel delivery.",
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Gold Coast Airport",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: goldCoastAirportContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  if (location.slug === "car-hire-surfers-paradise") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental - Surfers Paradise",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          areaServed: { "@type": "City", name: "Surfers Paradise" },
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Surfers Paradise",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: surfersParadiseContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  if (location.slug === "car-hire-southport") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental - Southport",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          areaServed: { "@type": "City", name: "Southport" },
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Southport",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: southportContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  if (location.slug === "car-hire-broadbeach") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental - Broadbeach",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          areaServed: { "@type": "City", name: "Broadbeach" },
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Broadbeach",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: broadbeachContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  if (location.slug === "car-hire-burleigh-heads") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental - Burleigh Heads",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          areaServed: { "@type": "City", name: "Burleigh Heads" },
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Burleigh Heads",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: burleighHeadsContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  if (location.slug === "car-hire-coolangatta") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "LocalBusiness",
          name: "QLD Car Rental - Coolangatta",
          url: pageUrl,
          telephone: "+611800753227",
          address: {
            "@type": "PostalAddress",
            streetAddress: "5 Wrights Place",
            addressLocality: "Arundel",
            addressRegion: "QLD",
            postalCode: "4214",
            addressCountry: "AU",
          },
          priceRange: "From $69/day",
          areaServed: { "@type": "City", name: "Coolangatta" },
        },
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
              item: absoluteUrl(getLocationsHubHref()),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: "Coolangatta",
              item: pageUrl,
            },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: coolangattaContent.faqs.map((faq) => ({
            "@type": "Question",
            name: sanitizePlainText(faq.question),
            acceptedAnswer: {
              "@type": "Answer",
              text: sanitizePlainText(faq.answer),
            },
          })),
        },
      ],
    }
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AutoRental",
        "@id": "https://qldcarhire.com.au/#business",
        name: "Queensland Car Rental",
        url: pageUrl,
        image: absoluteUrl(location.heroImage),
        address: {
          "@type": "PostalAddress",
          streetAddress: sanitizePlainText(location.address.streetAddress),
          addressLocality: sanitizePlainText(location.address.addressLocality),
          addressRegion: sanitizePlainText(location.address.addressRegion),
          postalCode: sanitizePlainText(location.address.postalCode),
          addressCountry: location.address.addressCountry,
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: location.geo.latitude,
          longitude: location.geo.longitude,
        },
        priceRange: "$$",
      },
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
            item: absoluteUrl(getLocationsHubHref()),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: sanitizePlainText(location.displayName),
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: location.faqs.map((faq) => ({
          "@type": "Question",
          name: sanitizePlainText(faq.question),
          acceptedAnswer: {
            "@type": "Answer",
            text: sanitizePlainText(faq.answer),
          },
        })),
      },
    ],
  }
}

export function serializeLocationPageJsonLd(schema: JsonLdObject) {
  return JSON.stringify(schema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}
