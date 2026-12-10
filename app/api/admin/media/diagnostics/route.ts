import { constants } from "node:fs"
import { access, stat } from "node:fs/promises"
import { ApiError, handleApiError, jsonError } from "@/lib/api"
import { requireAdmin } from "@/lib/auth/admin"
import {
  getStoredUploadPathCandidates,
  getUploadStorageDebugInfo,
  isUploadKind,
} from "@/lib/uploads"

export const runtime = "nodejs"

function getFileSystemError(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String(error.code)
  }

  return "UNKNOWN"
}

async function inspectPath(filePath: string) {
  try {
    const stats = await stat(filePath)
    let readable = false
    let readError: string | null = null

    try {
      await access(filePath, constants.R_OK)
      readable = true
    } catch (error) {
      readError = getFileSystemError(error)
    }

    return {
      path: filePath,
      exists: true,
      isFile: stats.isFile(),
      readable,
      readError,
      size: stats.size,
      modifiedAt: stats.mtime.toISOString(),
    }
  } catch (error) {
    return {
      path: filePath,
      exists: false,
      isFile: false,
      readable: false,
      readError: getFileSystemError(error),
      size: null,
      modifiedAt: null,
    }
  }
}

export async function GET(request: Request) {
  try {
    await requireAdmin()

    const { searchParams } = new URL(request.url)
    const kind = searchParams.get("kind")?.trim()
    const file = searchParams.get("file")?.trim()

    if (!kind || !file) {
      return jsonError("Provide both kind and file query parameters.", 400)
    }

    if (!isUploadKind(kind)) {
      return jsonError("Invalid media kind.", 400)
    }

    const candidates = getStoredUploadPathCandidates(kind, file)
    const pathsChecked = await Promise.all(candidates.map(inspectPath))

    return Response.json({
      kind,
      file,
      storage: getUploadStorageDebugInfo(),
      pathsChecked,
    })
  } catch (error) {
    if (error instanceof ApiError) {
      return handleApiError(error)
    }

    return handleApiError(error, "Unable to inspect media storage.")
  }
}
