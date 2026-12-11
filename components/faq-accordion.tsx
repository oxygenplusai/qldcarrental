"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"
import type { FAQ } from "@/lib/data"

interface FAQAccordionProps {
  faqs: FAQ[]
}

export function FAQAccordion({ faqs }: FAQAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null)
  const ref = useScrollAnimation<HTMLDivElement>()

  return (
    <div ref={ref} className="space-y-3 opacity-0">
      {faqs.map((faq) => (
        <div
          key={faq.id}
          className={cn(
            "group overflow-hidden rounded-lg border shadow-sm transition-all duration-300",
            openId === faq.id
              ? "border-car-yellow/25 bg-gradient-to-r from-car-yellow/12 via-white to-white shadow-[0_16px_40px_-28px_rgba(7,37,64,0.45)]"
              : "border-car-yellow/15 bg-white hover:border-car-yellow/25 hover:bg-gradient-to-r hover:from-car-yellow/12 hover:via-white hover:to-white"
          )}
        >
          <button
            onClick={() => setOpenId(openId === faq.id ? null : faq.id)}
            className={cn(
              "flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-gray-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-car-yellow/45"
            )}
          >
            <span className="pr-4 text-base font-bold leading-snug sm:text-lg">{faq.question}</span>
            <ChevronDown
              className={cn(
                "h-5 w-5 flex-shrink-0 text-gray-950 transition-transform duration-300",
                openId === faq.id ? "rotate-180" : ""
              )}
            />
          </button>
          <div
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
              openId === faq.id ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            )}
          >
            <div className="overflow-hidden">
              <div className="mx-5 border-t border-car-yellow/10 pb-5 pt-4">
                <p className="max-w-3xl text-sm leading-7 text-gray-600 sm:text-base">{faq.answer}</p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

