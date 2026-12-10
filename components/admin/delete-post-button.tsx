"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

interface DeletePostButtonProps {
  postId: string
}

export function DeletePostButton({ postId }: DeletePostButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
      disabled={isPending}
      onClick={() => {
        const confirmed = window.confirm("Delete this blog post?")

        if (!confirmed) {
          return
        }

        startTransition(async () => {
          const response = await fetch(`/api/admin/posts/${postId}`, {
            method: "DELETE",
          })

          if (!response.ok) {
            return
          }

          router.refresh()
        })
      }}
    >
      {isPending ? "Deleting..." : "Delete"}
    </Button>
  )
}
