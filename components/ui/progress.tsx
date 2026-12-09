"use client"

import * as React from "react"
import { Progress as ProgressPrimitive } from "radix-ui"

import { useInView } from "@/hooks/use-in-view"
import { cn } from "@/lib/utils"

function Progress({
  className,
  indicatorClassName,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  indicatorClassName?: string
}) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef)
  // Fill grows from empty the first time the bar is visible.
  const shownValue = inView ? Math.min(Math.max(value ?? 0, 0), 100) : 0

  return (
    <ProgressPrimitive.Root
      ref={rootRef}
      data-slot="progress"
      value={value}
      className={cn(
        "relative flex h-1.5 w-full items-center overflow-x-hidden rounded-full bg-muted",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn(
          "size-full flex-1 rounded-full bg-linear-to-r from-brand to-primary transition-transform duration-700 ease-(--ease-out-quint)",
          indicatorClassName
        )}
        style={{ transform: `translateX(-${100 - shownValue}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
