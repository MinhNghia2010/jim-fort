import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

interface SkeletonProps {
  className?: string
  children?: ReactNode
}

/**
 * A placeholder block shown while content loads. Decorative only: the
 * surrounding loading region announces itself once to screen readers.
 */
export function Skeleton({ className, children }: SkeletonProps) {
  return (
    <div aria-hidden="true" className={cn("skeleton rounded-full", className)}>
      {children}
    </div>
  )
}

/** A line of text: the block sits inside a box as tall as the real line. */
export function SkeletonLine({
  className,
  lineClassName = "h-5",
}: {
  className?: string
  lineClassName?: string
}) {
  return (
    <div aria-hidden="true" className={cn("flex items-center", lineClassName)}>
      <div className={cn("skeleton h-3 rounded-full", className)} />
    </div>
  )
}
