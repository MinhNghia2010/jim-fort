import type { ComponentProps, ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type StatusTone = "success" | "warning" | "danger" | "neutral" | "info"

interface StatusBadgeProps extends Omit<
  ComponentProps<typeof Badge>,
  "children"
> {
  status: string | null | undefined
  children?: ReactNode
  showDot?: boolean
}

const statusToneMap: Record<string, StatusTone> = {
  active: "success",
  accepted: "success",
  approved: "success",
  available: "success",
  completed: "success",
  paid: "success",
  responded: "success",
  success: "success",

  in_review: "info",
  in_progress: "info",
  redeemed: "info",
  rescheduled: "info",
  scheduled: "info",

  maintenance: "warning",
  "not sent": "warning",
  on_leave: "warning",
  open: "warning",
  pending: "warning",
  pending_member_decision: "warning",
  pending_payment: "warning",
  pending_pt_setup: "warning",

  broken: "danger",
  cancelled: "danger",
  canceled: "danger",
  failed: "danger",
  missed: "danger",
  rejected: "danger",
  terminated: "danger",

  archived: "neutral",
  closed: "neutral",
  disabled: "neutral",
  inactive: "neutral",
  read: "neutral",
  refunded: "neutral",
  retired: "neutral",
  unknown: "neutral",

  expired: "danger",
}

function normalizeStatus(status: string | null | undefined) {
  return status?.trim().toLowerCase() || "unknown"
}

function getStatusTone(status: string | null | undefined): StatusTone {
  return statusToneMap[normalizeStatus(status)] ?? "neutral"
}

function formatStatusLabel(status: string | null | undefined) {
  return normalizeStatus(status)
    .replaceAll("_", " ")
    .split(" ")
    .map((word) => (word === "pt" ? "PT" : word))
    .map((word) =>
      word === "PT" ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ")
}

function toneClassName(tone: StatusTone) {
  return cn(
    "h-6 gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold",
    tone === "success" &&
      "border-success/25 bg-success/10 text-success dark:bg-success/15",
    tone === "warning" &&
      "border-warning/30 bg-warning/10 text-warning dark:bg-warning/15",
    tone === "danger" &&
      "border-destructive/25 bg-destructive/10 text-destructive dark:bg-destructive/15",
    tone === "neutral" && "border-border bg-muted text-muted-foreground",
    tone === "info" && "border-info/25 bg-info/10 text-info dark:bg-info/15"
  )
}

function dotClassName(tone: StatusTone) {
  return cn(
    "size-1.5 rounded-full",
    tone === "success" && "bg-success",
    tone === "warning" && "bg-warning",
    tone === "danger" && "bg-destructive",
    tone === "neutral" && "bg-muted-foreground",
    tone === "info" && "bg-info"
  )
}

export function StatusBadge({
  status,
  children,
  className,
  showDot = false,
  variant = "outline",
  ...props
}: StatusBadgeProps) {
  const tone = getStatusTone(status)

  return (
    <Badge
      variant={variant}
      className={cn(toneClassName(tone), className)}
      {...props}
    >
      {showDot ? (
        <span className={dotClassName(tone)} aria-hidden="true" />
      ) : null}
      {children ?? formatStatusLabel(status)}
    </Badge>
  )
}
