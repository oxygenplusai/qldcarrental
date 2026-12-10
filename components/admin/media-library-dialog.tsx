"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MediaLibraryBrowser } from "@/components/admin/media-library-browser"
import type { MediaImageData } from "@/lib/types"

interface MediaLibraryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "single" | "multiple"
  title: string
  description: string
  selectedImages?: MediaImageData[]
  confirmLabel?: string
  onConfirmSelection: (images: MediaImageData[]) => void
}

export function MediaLibraryDialog({
  open,
  onOpenChange,
  mode,
  title,
  description,
  selectedImages = [],
  confirmLabel,
  onConfirmSelection,
}: MediaLibraryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl p-0 sm:max-w-6xl">
        <div className="max-h-[85vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <div className="mt-5">
            <MediaLibraryBrowser
              mode={mode}
              initialSelectedImages={selectedImages}
              confirmLabel={confirmLabel}
              onConfirmSelection={(images) => {
                onConfirmSelection(images)
                onOpenChange(false)
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

