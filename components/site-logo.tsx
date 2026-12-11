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
}: SiteLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70",
        className
      )}
      aria-label="Queensland Car Rental Home"
      onClick={onClick}
    >
      <svg
        viewBox="0 0 264 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Queensland Car Rental"
        className={cn(
          "h-10 w-auto shrink-0 transition-opacity duration-200 group-hover:opacity-95 sm:h-12",
          imageClassName
        )}
      >
        {/* Emblem container */}
        <rect
          x="2"
          y="6"
          width="48"
          height="48"
          rx="12"
          fill="#FFFFFF"
          fillOpacity="0.12"
          stroke="#FFFFFF"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />

        {/* Stylized road / coastal arc */}
        <path
          d="M11 40.5C18.5 36.2 33.5 36.2 41 40.5"
          stroke="#93C5FD"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Sleek minimalist car silhouette */}
        <path
          d="M12.5 34.5L15.4 26.8C16.2 24.7 18.2 23.3 20.5 23.3H31.5C33.8 23.3 35.8 24.7 36.6 26.8L39.5 34.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 34.5H40.5C41.6 34.5 42.5 33.6 42.5 32.5V31.2C42.5 30.1 41.6 29.2 40.5 29.2H11.5C10.4 29.2 9.5 30.1 9.5 31.2V32.5C9.5 33.6 10.4 34.5 11.5 34.5Z"
          fill="#FFFFFF"
          fillOpacity="0.18"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="34.5" r="2.6" fill="#FFFFFF" />
        <circle cx="35" cy="34.5" r="2.6" fill="#FFFFFF" />

        {/* Wordmark */}
        <text
          x="62"
          y="28"
          fill="#FFFFFF"
          fontFamily="var(--font-plus-jakarta-sans), 'Plus Jakarta Sans', system-ui, sans-serif"
          fontSize="19"
          fontWeight="800"
          letterSpacing="1.8"
        >
          QUEENSLAND
        </text>
        <rect x="62" y="34.5" width="22" height="2" rx="1" fill="#93C5FD" />
        <text
          x="90"
          y="42"
          fill="#DBEAFE"
          fontFamily="var(--font-plus-jakarta-sans), 'Plus Jakarta Sans', system-ui, sans-serif"
          fontSize="12"
          fontWeight="700"
          letterSpacing="3.4"
        >
          CAR RENTAL
        </text>
      </svg>
    </Link>
  )
}
