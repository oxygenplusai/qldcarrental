import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface SiteLogoProps {
  className?: string
  href?: string
  imageClassName?: string
  onClick?: () => void
  priority?: boolean
}

export function SiteLogo({
  className,
  href = "/",
  imageClassName,
  onClick,
  priority = false,
}: SiteLogoProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center", className)}
      aria-label="Home"
      onClick={onClick}
    >
      <Image
        src="/logo.png"
        alt="Site logo"
        width={196}
        height={64}
        priority={priority}
        className={cn("h-auto w-auto object-contain sm:h-12", imageClassName)}
      />
    </Link>
  )
}
