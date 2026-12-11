"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { MediaLibraryDialog } from "@/components/admin/media-library-dialog"
import { Button } from "@/components/ui/button"
import {
  DEFAULT_HERO_IMAGE,
  DEFAULT_HOMEPAGE_HERO_HEADING,
  DEFAULT_HOMEPAGE_HERO_SUBHEADING,
} from "@/lib/site-defaults"
import type { MediaImageData, SiteSettingsData } from "@/lib/types"

interface SiteSettingsFormProps {
  initialSettings: SiteSettingsData
}

export function SiteSettingsForm({ initialSettings }: SiteSettingsFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [heroImage, setHeroImage] = useState<MediaImageData | null>(initialSettings.heroImage)
  const [heroHeading, setHeroHeading] = useState(initialSettings.heroHeading)
  const [heroSubheading, setHeroSubheading] = useState(initialSettings.heroSubheading)
  const [isMediaDialogOpen, setIsMediaDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const previewImage = heroImage?.url ?? DEFAULT_HERO_IMAGE

  function saveSettings() {
    setError(null)
    setMessage(null)

    startTransition(async () => {
      const response = await fetch("/api/admin/settings/hero", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          heroImageId: heroImage?.id ?? null,
          heroHeading,
          heroSubheading,
        }),
      })

      const data = (await response.json().catch(() => null)) as { error?: string } | null

      if (!response.ok) {
        setError(data?.error || "Unable to update hero settings.")
        return
      }

      setMessage("Hero settings updated.")
      router.refresh()
    })
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Homepage Hero</h3>
          <p className="mt-2 text-sm text-gray-500">
            Update the homepage hero image and text. Blank text fields fall back to the default copy.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => setIsMediaDialogOpen(true)}>
          Select Image
        </Button>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="heroHeading" className="block text-sm font-semibold text-gray-700">
            Hero heading
          </label>
          <textarea
            id="heroHeading"
            value={heroHeading}
            onChange={(event) => setHeroHeading(event.target.value)}
            rows={3}
            maxLength={180}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-car-red focus:ring-2 focus:ring-car-red/15"
            placeholder={DEFAULT_HOMEPAGE_HERO_HEADING}
          />
          <p className="mt-1 text-xs text-gray-500">Use a line break where you want the heading to split.</p>
        </div>
        <div>
          <label htmlFor="heroSubheading" className="block text-sm font-semibold text-gray-700">
            Hero subheading
          </label>
          <textarea
            id="heroSubheading"
            value={heroSubheading}
            onChange={(event) => setHeroSubheading(event.target.value)}
            rows={3}
            maxLength={220}
            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-car-red focus:ring-2 focus:ring-car-red/15"
            placeholder={DEFAULT_HOMEPAGE_HERO_SUBHEADING}
          />
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100">
        <div className="relative aspect-[16/7] min-h-56">
          {heroImage?.url ? (
            <Image
              src={previewImage}
              alt={heroImage.altText || "Homepage hero banner preview"}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 900px"
              priority
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[linear-gradient(135deg,#041729_0%,#072540_48%,#0F4C81_100%)] px-6 text-center text-white">
              <p className="text-sm font-semibold tracking-wide text-sky-200">Default Sapphire Backdrop</p>
              <p className="mt-1 text-xs text-white/75">
                Choose a custom hero image from the Media Library whenever you are ready.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          className="bg-car-yellow text-white hover:bg-car-red"
          disabled={isPending}
          onClick={saveSettings}
        >
          {isPending ? "Saving..." : "Save Hero Settings"}
        </Button>
        {heroImage ? (
          <Button type="button" variant="outline" disabled={isPending} onClick={() => setHeroImage(null)}>
            Use Default Image
          </Button>
        ) : null}
      </div>

      {heroImage ? (
        <p className="mt-3 text-sm text-gray-500">Selected: {heroImage.fileName}</p>
      ) : (
        <p className="mt-3 text-sm text-gray-500">Current selection: default banner image.</p>
      )}
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-3 text-sm text-green-700">{message}</p> : null}

      <MediaLibraryDialog
        open={isMediaDialogOpen}
        onOpenChange={setIsMediaDialogOpen}
        mode="single"
        title="Choose Hero Image"
        description="Upload a new banner image or select an existing reusable media item."
        selectedImages={heroImage ? [heroImage] : []}
        confirmLabel="Use This Image"
        onConfirmSelection={(images) => setHeroImage(images[0] ?? null)}
      />
    </section>
  )
}
