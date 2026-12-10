"use client"

import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface BookingDialogProps {
  carName: string
  triggerLabel?: string
  triggerClassName?: string
  triggerVariant?: ComponentProps<typeof Button>["variant"]
  triggerSize?: ComponentProps<typeof Button>["size"]
}

const BOOKING_PHONE_LABEL = "+61 1800753227"
const BOOKING_PHONE_HREF = "tel:+611800753227"
const BOOKING_EMAIL = "sales@qldcarhire.com.au"

export function BookingDialog({
  carName,
  triggerLabel = "Book Now",
  triggerClassName,
  triggerVariant = "default",
  triggerSize = "default",
}: BookingDialogProps) {
  const emailHref = `mailto:${BOOKING_EMAIL}?subject=${encodeURIComponent(`Booking enquiry for ${carName}`)}`

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant={triggerVariant} size={triggerSize} className={triggerClassName}>
          {triggerLabel}
        </Button>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-2xl gap-0 overflow-hidden rounded-[1.5rem] border-0 p-0 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:w-[min(42rem,calc(100vw-2rem))] sm:rounded-[2rem]"
      >
        <div className="relative overflow-hidden rounded-t-[1.5rem] bg-car-yellow px-5 py-6 text-white sm:rounded-t-[2rem] sm:px-8 sm:py-8">
          <DialogClose className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/10 text-white/85 transition-colors hover:bg-white/16 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:right-5 sm:top-5 sm:h-11 sm:w-11">
            <span className="sr-only">Close</span>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6 18 18" />
              <path d="M18 6 6 18" />
            </svg>
          </DialogClose>
          <DialogHeader className="relative text-left">
            <DialogTitle className="max-w-full pr-12 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Reserve {carName}
            </DialogTitle>
            <DialogDescription className="mt-3 max-w-xl text-base leading-7 text-white/82 sm:text-lg sm:leading-8">
              For pricing confirmation, availability, pickup planning, and booking support, contact our team directly.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="max-h-[calc(100dvh-15rem)] overflow-y-auto overflow-x-hidden bg-white px-5 py-5 sm:max-h-[calc(100dvh-16rem)] sm:px-8 sm:py-7">
          <div className="mx-auto grid max-w-xl gap-4">
            <a
              href={BOOKING_PHONE_HREF}
              className="group min-w-0 rounded-2xl border border-car-yellow/20 bg-car-yellow/[0.06] p-5 transition-colors hover:border-car-yellow/40 hover:bg-car-yellow/[0.1] sm:rounded-[1.5rem] sm:p-6"
            >
              <div className="min-w-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">Call To Book</p>
                  <p className="mt-3 text-2xl font-black leading-tight tracking-tight text-gray-950 sm:text-3xl">
                    {BOOKING_PHONE_LABEL}
                  </p>
                  <p className="mt-3 text-base leading-7 text-gray-600">
                    Speak with our booking desk for instant availability checks and final rate confirmation.
                  </p>
                </div>
              </div>
            </a>

            <a
              href={emailHref}
              className="group min-w-0 rounded-2xl border border-gray-200 bg-gray-50 p-5 transition-colors hover:border-car-red/30 hover:bg-white sm:rounded-[1.5rem] sm:p-6"
            >
              <div className="min-w-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500">Email Booking</p>
                  <p className="mt-3 break-all text-2xl font-black leading-tight tracking-tight text-gray-950 sm:break-words sm:text-3xl">
                    {BOOKING_EMAIL}
                  </p>
                  <p className="mt-3 text-base leading-7 text-gray-600">
                    Send your rental dates, preferred pickup point, and driver details for a guided booking reply.
                  </p>
                </div>
              </div>
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
