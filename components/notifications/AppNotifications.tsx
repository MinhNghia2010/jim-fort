"use client"

import Link from "next/link"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import {
  Bell,
  CalendarClock,
  CreditCard,
  Dumbbell,
  Hourglass,
  MessageCircle,
  MessageSquareReply,
  UserPlus,
  Wrench,
  type LucideIcon,
} from "lucide-react"

import type {
  AppNotification,
  AppNotificationKind,
} from "@/app/(main)/notification-actions"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

// A read-only request stays independent of Next's navigation and mutation queue.
async function getNotifications(): Promise<AppNotification[]> {
  const response = await fetch("/api/notifications", {
    cache: "no-store",
    redirect: "error",
  })
  if (!response.ok) throw new Error("Notifications could not be loaded")
  return response.json()
}

const kindIcons: Record<AppNotificationKind, LucideIcon> = {
  signup: UserPlus,
  trainer: Dumbbell,
  feedback: MessageCircle,
  equipment: Wrench,
  payment: CreditCard,
  expiring: Hourglass,
  session: CalendarClock,
  reply: MessageSquareReply,
}

const REFRESH_AFTER_MS = 60_000
const MAX_STORED_IDS = 200

const relativeTime = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "short",
})

function formatRelative(at: string, now: number) {
  const seconds = Math.round((new Date(at).getTime() - now) / 1000)
  const abs = Math.abs(seconds)

  if (abs < 60) return seconds < 0 ? "just now" : "in a moment"
  if (abs < 3600) return relativeTime.format(Math.round(seconds / 60), "minute")
  if (abs < 86400)
    return relativeTime.format(Math.round(seconds / 3600), "hour")

  return relativeTime.format(Math.round(seconds / 86400), "day")
}

function storageKey(userId: string) {
  return `jf:notifications:read:${userId}`
}

// Read state lives in localStorage. Other tabs report changes through the
// "storage" event; this tab notifies its own subscribers after writing.
const readStateListeners = new Set<() => void>()

function subscribeReadState(listener: () => void) {
  readStateListeners.add(listener)
  window.addEventListener("storage", listener)

  return () => {
    readStateListeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

function readRawIds(userId: string) {
  try {
    return localStorage.getItem(storageKey(userId)) ?? "[]"
  } catch {
    return "[]"
  }
}

function parseIds(raw: string): string[] {
  try {
    const stored: unknown = JSON.parse(raw)
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : []
  } catch {
    return []
  }
}

function saveReadIds(userId: string, ids: string[]) {
  try {
    localStorage.setItem(
      storageKey(userId),
      JSON.stringify(ids.slice(-MAX_STORED_IDS))
    )
  } catch {
    // Private mode or a full quota: read state just won't persist.
  }

  readStateListeners.forEach((listener) => listener())
}

/**
 * Notification bell for owners, managers and members. Items come from
 * existing records; which ones were read is remembered in this browser.
 */
export function AppNotifications({ userId }: { userId: string }) {
  const [items, setItems] = useState<AppNotification[]>([])
  const [loadedAt, setLoadedAt] = useState(0)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const rawReadIds = useSyncExternalStore(
    subscribeReadState,
    () => readRawIds(userId),
    () => "[]"
  )
  const readIds = useMemo(() => parseIds(rawReadIds), [rawReadIds])
  const [open, setOpen] = useState(false)
  const lastLoad = useRef(0)
  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length

  const load = useCallback(() => {
    const now = Date.now()

    if (now - lastLoad.current < REFRESH_AFTER_MS) return
    lastLoad.current = now

    getNotifications().then(
      (nextItems) => {
        setItems(nextItems)
        setLoadedAt(Date.now())
        setStatus("ready")
      },
      () => setStatus((current) => (current === "ready" ? current : "error"))
    )
  }, [])

  useEffect(() => {
    const onFocus = () => load()

    load()
    window.addEventListener("focus", onFocus)

    return () => window.removeEventListener("focus", onFocus)
  }, [load])

  function markRead(ids: string[]) {
    saveReadIds(userId, [...new Set([...readIds, ...ids])])
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) load()
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          aria-label={
            unreadCount
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          className="relative bg-card shadow-card hover:bg-card hover:shadow-lift"
          size="icon"
          variant="ghost"
        >
          <Bell aria-hidden="true" />
          {unreadCount ? (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 size-2 animate-pop rounded-full bg-destructive ring-2 ring-card"
            />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Notifications"
        className="w-[22rem] max-w-[calc(100vw-2rem)] gap-0 overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Notifications</h2>
          {unreadCount ? (
            <button
              type="button"
              onClick={() => markRead(items.map((item) => item.id))}
              className="rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors outline-none hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              Mark all read
            </button>
          ) : null}
        </div>

        {items.length ? (
          <ul className="max-h-[22rem] divide-y overflow-y-auto">
            {items.map((item) => {
              const Icon = kindIcons[item.kind]
              const unread = !readIds.includes(item.id)

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    onClick={() => {
                      setOpen(false)
                      markRead([item.id])
                    }}
                    className="flex gap-3 px-4 py-3 transition-colors hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.04] focus-visible:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-muted-foreground"
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "flex items-start gap-2 text-sm leading-snug",
                          unread ? "font-semibold" : "text-muted-foreground"
                        )}
                      >
                        <span className="min-w-0 flex-1 break-words">
                          {unread ? (
                            <span className="sr-only">Unread. </span>
                          ) : null}
                          {item.title}
                        </span>
                        {unread ? (
                          <span
                            aria-hidden="true"
                            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
                          />
                        ) : null}
                      </span>
                      {item.detail ? (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {item.detail}
                        </span>
                      ) : null}
                      <span className="mt-1 block text-[11px] text-muted-foreground/80">
                        {formatRelative(item.at, loadedAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : (
          <p
            className="px-4 py-6 text-center text-sm text-muted-foreground"
            role="status"
          >
            {status === "loading"
              ? "Loading notifications…"
              : status === "error"
                ? "Notifications could not be loaded."
                : "You’re all caught up."}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
