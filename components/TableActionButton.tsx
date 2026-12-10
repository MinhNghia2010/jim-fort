import type * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type TableActionTone =
  | "create"
  | "view"
  | "edit"
  | "schedule"
  | "feedback"
  | "danger"

const toneClassNames: Record<TableActionTone, string> = {
  create:
    "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
  view: "border-transparent bg-foreground/[0.06] text-foreground hover:bg-foreground/10",
  edit: "border-border bg-card text-foreground hover:bg-muted",
  schedule:
    "border-transparent bg-foreground/[0.06] text-foreground hover:bg-foreground/10",
  feedback:
    "border-transparent bg-success-soft text-success hover:bg-success/15",
  danger:
    "border-transparent bg-destructive-soft text-destructive hover:bg-destructive/15",
}

type TableActionButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant"
> & {
  tone?: TableActionTone
}

export function TableActionButton({
  tone = "view",
  className,
  size = "sm",
  ...props
}: TableActionButtonProps) {
  return (
    <Button
      variant={tone === "create" ? "default" : "outline"}
      size={size}
      className={cn(
        "min-w-20 rounded-full border px-3.5 font-semibold shadow-none",
        toneClassNames[tone],
        className
      )}
      {...props}
    />
  )
}

export function TableActionIconButton({
  className,
  size = "icon-sm",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant">) {
  return (
    <Button
      variant="outline"
      size={size}
      className={cn(
        "rounded-full border-transparent bg-foreground/[0.05] text-muted-foreground shadow-none hover:bg-primary hover:text-primary-foreground",
        className
      )}
      {...props}
    />
  )
}
