"use client"

import { ReactNode } from "react"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"

interface AnimatedHeadingProps {
  children: ReactNode
  className?: string
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
}

export function AnimatedHeading({ children, className = "", as: Tag = "h2" }: AnimatedHeadingProps) {
  const ref = useScrollAnimation<HTMLHeadingElement>()

  return (
    <Tag ref={ref} className={`opacity-0 ${className}`}>
      {children}
    </Tag>
  )
}
