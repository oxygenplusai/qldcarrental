import { unstable_cache } from "next/cache"
import { ApiError } from "@/lib/api"
import { PUBLIC_SITE_SETTINGS_TAG } from "@/lib/cache-tags"
import { prisma } from "@/lib/prisma"
import { sanitizeLongFormText, sanitizePlainText } from "@/lib/sanitize"
import { getMediaImageById } from "@/lib/services/media"
import { DEFAULT_HOMEPAGE_HERO_HEADING, DEFAULT_HOMEPAGE_HERO_SUBHEADING } from "@/lib/site-defaults"
import type { MediaImageData, SiteSettingsData } from "@/lib/types"

const HOMEPAGE_HERO_SETTING_KEY = "homepage.hero"

function mapHeroImage(
  setting: {
    heroImageId: string | null
    heroImageUrl: string | null
    heroImageFileName: string | null
    heroImage: {
      id: string
      url: string
      fileName: string
      altText: string | null
    } | null
  } | null
): MediaImageData | null {
  if (!setting?.heroImageId && !setting?.heroImageUrl) {
    return null
  }

  if (setting.heroImage) {
    return {
      id: setting.heroImage.id,
      url: setting.heroImage.url,
      fileName: setting.heroImage.fileName,
      altText: setting.heroImage.altText ? sanitizePlainText(setting.heroImage.altText) : null,
    }
  }

  if (!setting.heroImageUrl || !setting.heroImageFileName) {
    return null
  }

  return {
    id: setting.heroImageId ?? HOMEPAGE_HERO_SETTING_KEY,
    url: setting.heroImageUrl,
    fileName: setting.heroImageFileName,
    altText: null,
  }
}

function normalizeHeroHeading(value?: string | null) {
  const sanitizedValue = value ? sanitizeLongFormText(value) : ""
  return sanitizedValue || null
}

function normalizeHeroSubheading(value?: string | null) {
  const sanitizedValue = value ? sanitizePlainText(value) : ""
  return sanitizedValue || null
}

async function readHomepageSettings(): Promise<SiteSettingsData> {
  const setting = await prisma.siteSetting.findUnique({
    where: {
      key: HOMEPAGE_HERO_SETTING_KEY,
    },
    select: {
      heroImageId: true,
      heroImageUrl: true,
      heroImageFileName: true,
      heroHeading: true,
      heroSubheading: true,
      heroImage: {
        select: {
          id: true,
          url: true,
          fileName: true,
          altText: true,
        },
      },
    },
  })

  return {
    heroImage: mapHeroImage(setting),
    heroHeading: normalizeHeroHeading(setting?.heroHeading) ?? DEFAULT_HOMEPAGE_HERO_HEADING,
    heroSubheading: normalizeHeroSubheading(setting?.heroSubheading) ?? DEFAULT_HOMEPAGE_HERO_SUBHEADING,
  }
}

const getCachedHomepageSettings = unstable_cache(
  readHomepageSettings,
  ["homepage-site-settings"],
  { revalidate: 300, tags: [PUBLIC_SITE_SETTINGS_TAG] }
)

export async function getHomepageSettings() {
  return getCachedHomepageSettings()
}

export async function getAdminSiteSettings() {
  return readHomepageSettings()
}

export async function updateHomepageHeroSettings({
  heroImageId,
  heroHeading,
  heroSubheading,
}: {
  heroImageId?: string | null
  heroHeading?: string | null
  heroSubheading?: string | null
}) {
  const normalizedHeroImageId = heroImageId?.trim() || null
  const heroImage = normalizedHeroImageId ? await getMediaImageById(normalizedHeroImageId) : null
  const normalizedHeroHeading = normalizeHeroHeading(heroHeading)
  const normalizedHeroSubheading = normalizeHeroSubheading(heroSubheading)

  if (normalizedHeroImageId && !heroImage) {
    throw new ApiError("The selected hero image could not be found.", 400)
  }

  const setting = await prisma.siteSetting.upsert({
    where: {
      key: HOMEPAGE_HERO_SETTING_KEY,
    },
    create: {
      key: HOMEPAGE_HERO_SETTING_KEY,
      heroImageId: heroImage?.id ?? null,
      heroImageUrl: heroImage?.url ?? null,
      heroImageFileName: heroImage?.fileName ?? null,
      heroHeading: normalizedHeroHeading,
      heroSubheading: normalizedHeroSubheading,
    },
    update: {
      heroImageId: heroImage?.id ?? null,
      heroImageUrl: heroImage?.url ?? null,
      heroImageFileName: heroImage?.fileName ?? null,
      heroHeading: normalizedHeroHeading,
      heroSubheading: normalizedHeroSubheading,
    },
    select: {
      heroImageId: true,
      heroImageUrl: true,
      heroImageFileName: true,
      heroHeading: true,
      heroSubheading: true,
      heroImage: {
        select: {
          id: true,
          url: true,
          fileName: true,
          altText: true,
        },
      },
    },
  })

  return {
    heroImage: mapHeroImage(setting),
    heroHeading: normalizeHeroHeading(setting.heroHeading) ?? DEFAULT_HOMEPAGE_HERO_HEADING,
    heroSubheading: normalizeHeroSubheading(setting.heroSubheading) ?? DEFAULT_HOMEPAGE_HERO_SUBHEADING,
  }
}
