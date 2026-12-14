"use client"

import type { ComponentProps } from "react"
import { useSyncExternalStore } from "react"
import Link from "@/components/WorkspaceLink"
import { ArrowLeft } from "lucide-react"

import {
  getPreviousAppPath,
  NAVIGATION_HISTORY_CHANGE_EVENT,
} from "@/components/NavigationHistoryTracker"
import { Skeleton } from "@/components/loading/Skeleton"
import { Button } from "@/components/ui/button"

interface HistoryBackButtonProps extends Pick<
  ComponentProps<typeof Button>,
  "className" | "variant" | "size"
> {
  fallbackHref: string
  label?: string
}

function subscribeToHistory(onChange: () => void) {
  window.addEventListener(NAVIGATION_HISTORY_CHANGE_EVENT, onChange)
  return () =>
    window.removeEventListener(NAVIGATION_HISTORY_CHANGE_EVENT, onChange)
}

export function HistoryBackPlaceholder({ label = "Back" }: { label?: string }) {
  return (
    <Skeleton className="flex h-8 w-fit items-center gap-1 px-3 text-[12.5px] font-semibold">
      <span className="size-3.5" />
      <span className="invisible">{label}</span>
    </Skeleton>
  )
}

export function HistoryBackButton({
  fallbackHref,
  label = "Back",
  className,
  variant,
  size,
}: HistoryBackButtonProps) {
  // Keep the parent list’s filters when available, but never let unrelated
  // browser history override the destination advertised by this button.
  const previous = useSyncExternalStore(
    subscribeToHistory,
    getPreviousAppPath,
    () => null
  )
  const href =
    previous?.split("?")[0] === fallbackHref ? previous : fallbackHref

  return (
    <Button asChild variant={variant} size={size} className={className}>
      <Link href={href} replace>
        <ArrowLeft data-icon="inline-start" />
        <span>{label}</span>
      </Link>
    </Button>
  )
}
