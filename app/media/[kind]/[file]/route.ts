import { readFile } from "node:fs/promises"
import { ApiError } from "@/lib/api"
import {
  getStoredUploadPathCandidates,
  getUploadMimeType,
  isUploadKind,
} from "@/lib/uploads"

interface MediaRouteContext {
  params: Promise<{
    kind: string
    file: string
  }>
}

function mediaNotFound() {
  return new Response("Not found", { status: 404 })
}

export async function GET(_request: Request, context: MediaRouteContext) {
  try {
    const { kind, file } = await context.params

    if (!isUploadKind(kind)) {
      return mediaNotFound()
    }

    let buffer: Buffer | null = null

    for (const filePath of getStoredUploadPathCandidates(kind, file)) {
      try {
        buffer = await readFile(filePath)
        break
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "ENOENT"
        ) {
          continue
        }

        throw error
      }
    }

    if (!buffer) {
      return mediaNotFound()
    }

    return new Response(buffer, {
      headers: {
        "Content-Type": getUploadMimeType(file),
        "Content-Length": String(buffer.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Disposition": `inline; filename="${file}"`,
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "cross-origin",
        "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'none'; sandbox",
      },
    })
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return mediaNotFound()
    }

    if (error instanceof ApiError) {
      return mediaNotFound()
    }

    console.error("Unable to serve uploaded media.", error)
    return new Response("Unable to load media.", { status: 500 })
  }
}
