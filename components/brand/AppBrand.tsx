import type { ComponentProps } from "react"
import { Dumbbell } from "lucide-react"

import { cn } from "@/lib/utils"

interface AppBrandProps extends ComponentProps<"div"> {
  showSubtitle?: boolean
  subtitle?: string
  size?: "default" | "lg"
}

export function AppBrand({
  className,
  showSubtitle = true,
  subtitle = "Gym management",
  size = "default",
  ...props
}: AppBrandProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2.5",
        size === "lg" && "gap-3",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-[0.8rem] bg-[var(--pill)] text-[var(--on-pill)] shadow-lift",
          size === "lg" && "size-12 rounded-[0.95rem]"
        )}
      >
        <Dumbbell aria-hidden="true" className="size-5" />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span
          className={cn(
            "truncate text-[15px] leading-tight font-semibold tracking-[-0.01em]",
            size === "lg" && "text-lg"
          )}
        >
          Jim Fort
        </span>
        {showSubtitle ? (
          <span className="truncate text-xs leading-tight text-muted-foreground">
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  )
}
