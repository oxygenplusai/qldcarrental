"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

interface AdminSessionExpiryGuardProps {
  expiresAt: string
}

export function AdminSessionExpiryGuard({ expiresAt }: AdminSessionExpiryGuardProps) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    let cancelled = false
    const expiresAtTime = new Date(expiresAt).getTime()
    const logout = async () => {
      await fetch("/api/admin/logout", {
        method: "POST",
      }).catch(() => null)

      if (cancelled) {
        return
      }

      const loginUrl = new URL("/admin/login", window.location.origin)
      loginUrl.searchParams.set("redirectTo", pathname)
      loginUrl.searchParams.set("reason", "expired")

      router.replace(`${loginUrl.pathname}${loginUrl.search}`)
      router.refresh()
    }

    const remainingMs = expiresAtTime - Date.now()

    if (remainingMs <= 0) {
      void logout()
      return () => {
        cancelled = true
      }
    }

    const timeoutId = window.setTimeout(() => {
      void logout()
    }, remainingMs)

    return () => {
      cancelled = true
      window.clearTimeout(timeoutId)
    }
  }, [expiresAt, pathname, router])

  return null
}
