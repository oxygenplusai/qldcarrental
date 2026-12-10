import { ApiError, handleApiError, jsonError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import { createMediaImageRecord, listAdminMedia } from "@/lib/services/media"
import { deleteStoredImageFileByUrl, saveMediaLibraryImage } from "@/lib/uploads"
import { mediaUploadPayloadSchema } from "@/lib/validation/media"

export const runtime = "nodejs"

function parsePayload(rawPayload: FormDataEntryValue | null) {
  if (typeof rawPayload !== "string") {
    return {}
  }

  try {
    return JSON.parse(rawPayload)
  } catch {
    throw new ApiError("Invalid media upload payload.", 400)
  }
}

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const { searchParams } = new URL(request.url)
    const result = await listAdminMedia({
      page: searchParams.get("page") ? Number(searchParams.get("page")) : undefined,
      pageSize: searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : undefined,
      search: searchParams.get("search") ?? undefined,
    })

    return Response.json({ images: result.items, pagination: result.pagination })
  } catch (error) {
    return handleApiError(error, "Unable to load media library.")
  }
}

export async function POST(request: Request) {
  const savedImages: Array<{ url: string; fileName: string }> = []

  try {
    await requireAdmin()
    const formData = await request.formData()
    const payload = mediaUploadPayloadSchema.parse(parsePayload(formData.get("payload")))
    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)

    if (files.length === 0) {
      return jsonError("Select at least one image to upload.", 400)
    }

    const createdImages = []

    for (const file of files) {
      const storedImage = await saveMediaLibraryImage(file, "media")
      savedImages.push({ url: storedImage.url, fileName: storedImage.fileName })
      const createdImage = await createMediaImageRecord(storedImage, payload)
      createdImages.push(createdImage)
    }

    return Response.json({ images: createdImages }, { status: 201 })
  } catch (error) {
    await Promise.all(
      savedImages.map((image) => deleteStoredImageFileByUrl(image.url, image.fileName))
    )

    return handleApiError(error, "Unable to upload media.")
  }
}

