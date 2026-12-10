'use client'

import { ReactNode } from "react"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"

interface AnimatedSectionProps {
  children: ReactNode
  className?: string
  delay?: number
  id?: string
}

export function AnimatedSection({ children, className = "", delay = 0, id }: AnimatedSectionProps) {
  const ref = useScrollAnimation<HTMLElement>()

  return (
    <section
      ref={ref}
      id={id}
      className={`opacity-0 ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </section>
  )
}
