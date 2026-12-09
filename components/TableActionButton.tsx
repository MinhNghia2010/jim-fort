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
  view: "border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground",
  edit: "border-warning/30 bg-warning/10 text-warning hover:border-warning/50 hover:bg-warning/15",
  schedule:
    "border-info/30 bg-info/10 text-info hover:border-info/50 hover:bg-info/15",
  feedback:
    "border-success/30 bg-success/10 text-success hover:border-success/50 hover:bg-success/15",
  danger:
    "border-destructive/35 bg-destructive/10 text-destructive hover:bg-destructive/20",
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
        "min-w-20 rounded-full border px-3 font-semibold shadow-none",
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
        "rounded-full border-border bg-card text-muted-foreground shadow-none hover:border-primary/30 hover:bg-accent hover:text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}
