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
    <div
      aria-hidden="true"
      className={cn("skeleton max-w-full rounded-full", className)}
    >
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
      <div className={cn("skeleton h-3 max-w-full rounded-full", className)} />
    </div>
  )
}

/** Let known copy wrap naturally, including in narrow cards and page headings. */
export function SkeletonText({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="rounded-[0.35em] bg-current/[0.08] box-decoration-clone select-none"
    >
      <span className="invisible">{children}</span>
    </span>
  )
}
