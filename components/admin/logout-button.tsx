"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      className={cn(
        "border-white/25 bg-white/10 text-white hover:bg-white hover:text-car-red",
        className
      )}
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await fetch("/api/admin/logout", { method: "POST" })
          router.push("/admin/login")
          router.refresh()
        })
      }
    >
      {isPending ? "Signing Out..." : "Sign Out"}
    </Button>
  )
}
