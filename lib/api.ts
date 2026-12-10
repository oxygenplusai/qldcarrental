import { ZodError } from "zod"
import { NextResponse } from "next/server"

export class ApiError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  )
}

export function noStoreJson<T>(body: T, init: ResponseInit = {}) {
  const headers = new Headers(init.headers)

  headers.set("Cache-Control", "no-store, max-age=0")

  return Response.json(body, {
    ...init,
    headers,
  })
}

export function handleApiError(error: unknown, fallbackMessage = "Something went wrong.") {
  if (error instanceof ApiError) {
    return jsonError(error.message, error.status)
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]

    if (!firstIssue) {
      return jsonError("Please review the submitted data and try again.", 400)
    }

    return jsonError(firstIssue.message, 400)
  }

  console.error(error)
  return jsonError(fallbackMessage, 500)
}

export function handlePublicApiError(error: unknown, fallbackMessage = "Something went wrong.") {
  if (error instanceof ApiError) {
    if (error.status >= 500) {
      console.error(error)
      return jsonError(fallbackMessage, error.status)
    }

    return jsonError(error.message, error.status)
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]

    return jsonError(firstIssue?.message ?? "Please review the submitted data and try again.", 400)
  }

  console.error(error)
  return jsonError(fallbackMessage, 500)
}
