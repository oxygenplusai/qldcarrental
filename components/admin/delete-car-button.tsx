"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

interface DeleteCarButtonProps {
  carId: string
}

export function DeleteCarButton({ carId }: DeleteCarButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
      disabled={isPending}
      onClick={() => {
        const confirmed = window.confirm("Delete this car listing?")

        if (!confirmed) {
          return
        }

        startTransition(async () => {
          const response = await fetch(`/api/admin/cars/${carId}`, {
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
