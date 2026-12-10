import Link from "next/link"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const homepageCtaButtonClass =
  "h-11 rounded-xl border-car-yellow bg-white px-8 text-sm font-medium text-car-dark hover:bg-car-yellow hover:text-white"

interface HomepageCtaButtonProps {
  href: string
  children: ReactNode
  className?: string
}

export function HomepageCtaButton({ href, children, className }: HomepageCtaButtonProps) {
  return (
    <Button variant="outline" className={cn(homepageCtaButtonClass, className)} asChild>
      <Link href={href}>{children}</Link>
    </Button>
  )
}

