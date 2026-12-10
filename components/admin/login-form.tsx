"use client"

import { useState, useTransition } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

function getSafeRedirectTo(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/admin"
  }

  const normalizedValue = value.replace(/\/+$/, "") || "/"

  if (normalizedValue === "/admin/login" || normalizedValue.startsWith("/api/")) {
    return "/admin"
  }

  return value
}

export function AdminLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const redirectTo = getSafeRedirectTo(searchParams.get("redirectTo"))
  const reason = searchParams.get("reason")

  async function handleSubmit(formData: FormData) {
    setError(null)

    startTransition(async () => {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null
        setError(data?.error || "Unable to sign in.")
        return
      }

      router.push(redirectTo)
      router.refresh()
    })
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-gray-700">
          Email
        </label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-gray-700">
          Password
        </label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {!error && reason === "expired" ? (
        <p className="text-sm text-amber-600">Your admin session expired. Please sign in again.</p>
      ) : null}
      {!error && reason === "invalid" ? (
        <p className="text-sm text-amber-600">Your session is no longer valid. Please sign in again.</p>
      ) : null}

      <Button type="submit" className="w-full bg-car-yellow hover:bg-car-red text-white" disabled={isPending}>
        {isPending ? "Signing In..." : "Sign In"}
      </Button>
    </form>
  )
}
