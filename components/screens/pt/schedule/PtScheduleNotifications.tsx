"use client"

import { useEffect, useState } from "react"
import { Bell } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  formatScheduleSessionRange,
  scheduleShortDate,
} from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

type ScheduleNotification = {
  id: string
  session_id: string
  kind: "scheduled" | "cancelled" | "makeup_requested"
  member_name: string | null
  starts_at: string
  ends_at: string
  read_at: string | null
}

let nextChannelId = 0

function notificationTitle(notification: ScheduleNotification) {
  switch (notification.kind) {
    case "scheduled":
      return "New training session"
    case "makeup_requested":
      return "Member cancelled a session · Make-up requested"
    case "cancelled":
      return "Training session cancelled"
  }
}

function notificationDetails({
  member_name,
  starts_at,
  ends_at,
}: ScheduleNotification) {
  return [
    member_name,
    scheduleShortDate.format(new Date(starts_at)),
    formatScheduleSessionRange(starts_at, ends_at),
  ]
    .filter(Boolean)
    .join(" · ")
}

export function PtScheduleNotifications({ ptId }: { ptId: string }) {
  const [notifications, setNotifications] = useState<ScheduleNotification[]>([])
  const [loadStatus, setLoadStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  )
  const [open, setOpen] = useState(false)
  const hasUnread = notifications.some((item) => !item.read_at)

  useEffect(() => {
    const supabase = createClient()
    let active = true
    let requestVersion = 0
    let refreshTimer: number | undefined

    async function loadNotifications() {
      const version = ++requestVersion
      const { data, error } = await supabase
        .from("pt_schedule_notifications")
        .select("id,session_id,kind,member_name,starts_at,ends_at,read_at")
        .eq("pt_id", ptId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(30)
        .returns<ScheduleNotification[]>()

      if (!active || version !== requestVersion) return

      if (error) {
        setLoadStatus("error")
        return
      }

      setNotifications(data)
      setLoadStatus("ready")
    }

    function queueRefresh() {
      if (!active) return

      window.clearTimeout(refreshTimer)
      refreshTimer = window.setTimeout(loadNotifications, 150)
    }

    const filter = {
      schema: "public",
      table: "pt_schedule_notifications",
      filter: `pt_id=eq.${ptId}`,
    }

    const channel = supabase
      .channel(`pt-schedule-notifications:${ptId}:${++nextChannelId}`)
      .on<ScheduleNotification>(
        "postgres_changes",
        { ...filter, event: "INSERT" },
        ({ new: notification }) => {
          if (!active) return

          toast.info(notificationTitle(notification), {
            id: notification.id,
            description: notificationDetails(notification),
          })
          queueRefresh()
        }
      )
      .on("postgres_changes", { ...filter, event: "UPDATE" }, queueRefresh)
      .subscribe((status) => {
        if (active && status === "SUBSCRIBED") void loadNotifications()
      })

    void loadNotifications()
    window.addEventListener("focus", loadNotifications)

    return () => {
      active = false
      window.clearTimeout(refreshTimer)
      window.removeEventListener("focus", loadNotifications)
      void supabase.removeChannel(channel)
    }
  }, [ptId])

  async function markRead(notification: ScheduleNotification) {
    if (notification.read_at) return

    const readAt = new Date().toISOString()
    const { error } = await createClient()
      .from("pt_schedule_notifications")
      .update({ read_at: readAt })
      .eq("id", notification.id)
      .eq("pt_id", ptId)
      .is("read_at", null)

    if (!error) {
      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, read_at: readAt } : item
        )
      )
    }
  }

  async function markAllRead() {
    const readAt = new Date().toISOString()
    const { error } = await createClient()
      .from("pt_schedule_notifications")
      .update({ read_at: readAt })
      .eq("pt_id", ptId)
      .is("read_at", null)

    if (!error) {
      setNotifications((current) =>
        current.map((item) =>
          item.read_at ? item : { ...item, read_at: readAt }
        )
      )
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          aria-label={
            hasUnread
              ? "Unread schedule notifications"
              : "Schedule notifications"
          }
          className="relative bg-card shadow-card hover:bg-card hover:shadow-lift"
          size="icon"
          variant="ghost"
        >
          <Bell aria-hidden="true" />
          {hasUnread ? (
            <span className="absolute top-2 right-2 size-2 rounded-full bg-destructive ring-2 ring-card" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Schedule notifications"
        className="w-80 max-w-[calc(100vw-2rem)] gap-0 overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Schedule notifications</h2>
          {hasUnread ? (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors outline-none hover:bg-foreground/[0.05] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              Mark all read
            </button>
          ) : null}
        </div>
        {loadStatus === "error" ? (
          <p className="px-4 py-3 text-muted-foreground" role="status">
            Schedule notifications could not be loaded.
          </p>
        ) : null}
        {notifications.length ? (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {notifications.map((notification) => (
              <li key={notification.id}>
                <Link
                  className="block px-4 py-3 transition-colors hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.04] focus-visible:outline-none"
                  href={`/schedule/sessions/${notification.session_id}`}
                  prefetch={false}
                  onClick={() => {
                    setOpen(false)
                    void markRead(notification)
                  }}
                >
                  <span
                    className={cn(
                      "flex items-center gap-2",
                      !notification.read_at && "font-semibold"
                    )}
                  >
                    {!notification.read_at ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="size-1.5 shrink-0 rounded-full bg-destructive"
                        />
                        <span className="sr-only">Unread. </span>
                      </>
                    ) : null}
                    {notificationTitle(notification)}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {notificationDetails(notification)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {!notifications.length && loadStatus !== "error" ? (
          <p className="px-4 py-5 text-muted-foreground" role="status">
            {loadStatus === "loading"
              ? "Loading notifications…"
              : "No schedule notifications yet."}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
