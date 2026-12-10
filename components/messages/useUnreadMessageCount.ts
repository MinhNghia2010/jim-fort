"use client"

import { useEffect, useState } from "react"

import {
  isMessagingRole,
  MESSAGES_CHANGED_EVENT,
  ownColumn,
} from "@/lib/messages"
import type { Role } from "@/lib/routes"
import { createClient } from "@/lib/supabase/client"

let nextChannelId = 0

/**
 * Unread messages sent to this user, kept live over Supabase Realtime.
 * Stays 0 for roles without messaging, or before the messages table exists.
 */
export function useUnreadMessageCount(userId: string, role: Role) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!isMessagingRole(role)) return

    const column = ownColumn(role)
    const supabase = createClient()
    let active = true
    let version = 0
    let timer: number | undefined

    async function load() {
      const current = ++version
      const { count: unread, error } = await supabase
        .from("pt_member_messages")
        .select("id", { count: "exact", head: true })
        .eq(column, userId)
        .neq("sender_id", userId)
        .is("read_at", null)

      if (!active || current !== version || error) return
      setCount(unread ?? 0)
    }

    function queueLoad() {
      window.clearTimeout(timer)
      timer = window.setTimeout(load, 150)
    }

    const channel = supabase
      .channel(`unread-messages:${userId}:${++nextChannelId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pt_member_messages",
          filter: `${column}=eq.${userId}`,
        },
        queueLoad
      )
      .subscribe()

    void load()
    window.addEventListener(MESSAGES_CHANGED_EVENT, queueLoad)
    window.addEventListener("focus", queueLoad)

    return () => {
      active = false
      window.clearTimeout(timer)
      window.removeEventListener(MESSAGES_CHANGED_EVENT, queueLoad)
      window.removeEventListener("focus", queueLoad)
      void supabase.removeChannel(channel)
    }
  }, [role, userId])

  return isMessagingRole(role) ? count : 0
}
