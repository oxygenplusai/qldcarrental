'use client'

import { useRef, useEffect } from "react"
import { cn } from "@/lib/utils"
import { useScrollAnimation } from "@/hooks/use-scroll-animation"

interface SectionTitleProps {
  title: string
  subtitle?: string
  variant?: "light" | "dark"
  className?: string
}

export function SectionTitle({ title, subtitle, variant = "light", className }: SectionTitleProps) {
  // Words to highlight in yellow
  const highlightWords = ["signatures", "sale", "premium", "services", "questions", "blog", "featured", "fleet"]
  const ref = useScrollAnimation<HTMLDivElement>()
  
  const renderTitle = () => {
    const words = title.split(" ")
    return words.map((word, index) => {
      const isHighlight = highlightWords.some(hw => word.toLowerCase().includes(hw))
      return (
        <span key={index}>
          {isHighlight ? (
            <span className="text-car-yellow">{word}</span>
          ) : (
            word
          )}
          {index < words.length - 1 ? " " : ""}
        </span>
      )
    })
  }

  return (
    <div ref={ref} className={cn("text-center mb-8 sm:mb-10 opacity-0", className)}>
      <h2
        className={cn(
          "text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight uppercase text-balance",
          variant === "dark" ? "text-white" : "text-gray-900"
        )}
      >
        {renderTitle()}
      </h2>
      {subtitle && (
        <p
          className={cn(
            "mt-2 text-sm sm:text-base max-w-2xl mx-auto",
            variant === "dark" ? "text-gray-300" : "text-gray-500"
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  )
}

