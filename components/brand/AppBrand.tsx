import type { ComponentProps } from "react"
import { Dumbbell } from "lucide-react"

import { cn } from "@/lib/utils"

interface AppBrandProps extends ComponentProps<"div"> {
  showSubtitle?: boolean
  size?: "default" | "lg"
}

export function AppBrand({
  className,
  showSubtitle = true,
  size = "default",
  ...props
}: AppBrandProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3",
        size === "lg" && "gap-4",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-brand to-primary text-brand-foreground",
          size === "lg" && "size-12 rounded-xl"
        )}
      >
        <Dumbbell aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <span
          className={cn(
            "truncate font-heading text-xl leading-none font-bold tracking-wide uppercase",
            size === "lg" && "text-2xl"
          )}
        >
          Jim Fort
        </span>
        {showSubtitle ? (
          <span className="truncate text-[0.7rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Gym operations
          </span>
        ) : null}
      </div>
    </div>
  )
}
