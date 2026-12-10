"use client"

import { useDeferredValue, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { AdminMediaItem, MediaImageData, PaginationMeta } from "@/lib/types"

type MediaBrowserMode = "manage" | "single" | "multiple"

interface MediaLibraryBrowserProps {
  mode?: MediaBrowserMode
  initialSelectedImages?: MediaImageData[]
  onConfirmSelection?: (images: MediaImageData[]) => void
  confirmLabel?: string
}

function formatBytes(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
  }

  if (size >= 1024) {
    return `${Math.round(size / 1024)} KB`
  }

  return `${size} B`
}

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  pageSize: 12,
  totalItems: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
}

export function MediaLibraryBrowser({
  mode = "manage",
  initialSelectedImages = [],
  onConfirmSelection,
  confirmLabel = "Use Selected Images",
}: MediaLibraryBrowserProps) {
  const [items, setItems] = useState<AdminMediaItem[]>([])
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION)
  const [selectedImages, setSelectedImages] = useState<MediaImageData[]>(initialSelectedImages)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [altText, setAltText] = useState("")
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [isBusy, setIsBusy] = useState(false)
  const deferredSearch = useDeferredValue(search)

  const selectedIdSet = useMemo(
    () => new Set(selectedImages.map((image) => image.id)),
    [selectedImages]
  )

  useEffect(() => {
    setSelectedImages(initialSelectedImages)
  }, [initialSelectedImages])

  useEffect(() => {
    let ignore = false

    async function loadMedia() {
      try {
        setError(null)
        const params = new URLSearchParams({
          page: String(page),
          pageSize: "12",
        })

        if (deferredSearch.trim()) {
          params.set("search", deferredSearch.trim())
        }

        const response = await fetch(`/api/admin/media?${params.toString()}`, {
          cache: "no-store",
        })
        const data = (await response.json().catch(() => null)) as
          | { images?: AdminMediaItem[]; pagination?: PaginationMeta; error?: string }
          | null

        if (!response.ok) {
          throw new Error(data?.error || "Unable to load media library.")
        }

        if (!ignore) {
          setItems(data?.images ?? [])
          setPagination(data?.pagination ?? DEFAULT_PAGINATION)
        }
      } catch (loadError) {
        if (!ignore) {
          setItems([])
          setPagination(DEFAULT_PAGINATION)
          setError(loadError instanceof Error ? loadError.message : "Unable to load media library.")
        }
      }
    }

    void loadMedia()

    return () => {
      ignore = true
    }
  }, [deferredSearch, page, refreshKey])

  useEffect(() => {
    setPage(1)
  }, [deferredSearch])

  function toggleSelection(item: AdminMediaItem) {
    if (mode === "manage") {
      return
    }

    setSelectedImages((current) => {
      const existing = current.find((image) => image.id === item.id)

      if (mode === "single") {
        if (existing && current.length === 1) {
          return current
        }

        return [
          {
            id: item.id,
            url: item.url,
            fileName: item.fileName,
            altText: item.altText,
          },
        ]
      }

      if (existing) {
        return current.filter((image) => image.id !== item.id)
      }

      return [
        ...current,
        {
          id: item.id,
          url: item.url,
          fileName: item.fileName,
          altText: item.altText,
        },
      ]
    })
  }

  function handleUploadFileSelection(event: React.ChangeEvent<HTMLInputElement>) {
    setUploadFiles(Array.from(event.target.files ?? []))
  }

  async function handleUpload() {
    if (uploadFiles.length === 0) {
      setError("Select at least one image to upload.")
      return
    }

    setError(null)
    setMessage(null)

    setIsBusy(true)
    try {
      const formData = new FormData()
      formData.append(
        "payload",
        JSON.stringify({
          altText,
        })
      )

      uploadFiles.forEach((file) => {
        formData.append("files", file)
      })

      const response = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      })

      const data = (await response.json().catch(() => null)) as
        | { images?: AdminMediaItem[]; error?: string }
        | null

      if (!response.ok) {
        setError(data?.error || "Unable to upload media.")
        return
      }

      setUploadFiles([])
      setAltText("")
      setPage(1)
      setRefreshKey((current) => current + 1)
      setMessage(
        (data?.images?.length ?? 0) > 1 ? "Images uploaded." : "Image uploaded."
      )
    } finally {
      setIsBusy(false)
    }
  }

  async function handleDelete(item: AdminMediaItem) {
    setError(null)
    setMessage(null)

    setIsBusy(true)
    try {
      const response = await fetch(`/api/admin/media/${item.id}`, {
        method: "DELETE",
      })

      const data = (await response.json().catch(() => null)) as { error?: string } | null

      if (!response.ok) {
        setError(data?.error || "Unable to delete media item.")
        return
      }

      setItems((current) => current.filter((image) => image.id !== item.id))
      setSelectedImages((current) => current.filter((image) => image.id !== item.id))
      setMessage("Media item deleted.")
      setRefreshKey((current) => current + 1)
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by file name or alt text"
        />
        <Input
          value={altText}
          onChange={(event) => setAltText(event.target.value)}
          placeholder="Optional alt text for uploaded image(s)"
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
        <Input
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          multiple
          onChange={handleUploadFileSelection}
          className="min-w-0"
        />
        <div className="flex justify-start xl:justify-end">
          <Button type="button" onClick={handleUpload} disabled={isBusy || uploadFiles.length === 0}>
            Upload
          </Button>
        </div>
      </div>

      {uploadFiles.length > 0 ? (
        <p className="text-sm text-gray-500">
          Ready to upload: {uploadFiles.map((file) => file.name).join(", ")}
        </p>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-green-700">{message}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => {
          const isSelected = selectedIdSet.has(item.id)
          const isUsed = item.usage.total > 0

          return (
            <div
              key={item.id}
              className={`rounded-2xl border bg-white p-3 shadow-sm transition ${
                isSelected ? "border-car-yellow ring-2 ring-car-yellow/20" : "border-gray-200"
              }`}
            >
              <button
                type="button"
                className="block w-full text-left"
                onClick={() => toggleSelection(item)}
                disabled={mode === "manage"}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-gray-100">
                  <Image
                    src={item.url}
                    alt={item.altText || item.fileName}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
              </button>

              <div className="mt-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">{item.fileName}</p>
                    <p className="text-xs text-gray-500">
                      {item.mimeType} • {formatBytes(item.size)}
                    </p>
                  </div>
                  {isUsed ? (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                      In use
                    </span>
                  ) : null}
                </div>

                <p className="line-clamp-2 text-xs text-gray-500">
                  {item.altText || "No alt text set."}
                </p>

                <div className="text-xs text-gray-500">
                  Used in {item.usage.cars} car(s), {item.usage.blogPosts} blog post(s), {item.usage.brandLogos} brand logo(s), {item.usage.settings} setting(s)
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {mode !== "manage" ? (
                    <Button
                      type="button"
                      variant={isSelected ? "outline" : "default"}
                      className={isSelected ? "" : "bg-car-yellow text-white hover:bg-car-red"}
                      onClick={() => toggleSelection(item)}
                    >
                      {isSelected ? "Selected" : mode === "single" ? "Select" : "Add"}
                    </Button>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy || isUsed}
                    onClick={() => handleDelete(item)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-sm text-gray-500">
          No media found yet.
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Page {pagination.page} of {Math.max(1, pagination.totalPages)}
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!pagination.hasPreviousPage || isBusy}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!pagination.hasNextPage || isBusy}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {mode !== "manage" ? (
        <div className="flex justify-end">
          <Button
            type="button"
            className="bg-car-yellow text-white hover:bg-car-red"
            disabled={selectedImages.length === 0 || isBusy}
            onClick={() => onConfirmSelection?.(selectedImages)}
          >
            {confirmLabel}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
