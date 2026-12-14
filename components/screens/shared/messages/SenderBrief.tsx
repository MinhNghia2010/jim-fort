"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import { Smartphone } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/StatusBadge"
import { createClient } from "@/lib/supabase/client"
import type { MessageContact, MessagingRole } from "@/lib/messages"

const day = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
})
export const briefDate = (value: string) => day.format(new Date(value))

export function SenderBrief({
  conversationId,
  name,
  subtitle,
  avatar,
  tag,
  phone,
  rows,
  children,
  href,
}: {
  conversationId: string
  name: string
  subtitle: string
  avatar?: string | null
  tag: ReactNode
  phone?: string | null
  rows: [string, ReactNode][]
  children?: ReactNode
  href?: string
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
  return (
    <aside
      aria-label="Sender details"
      className="hidden flex-col border-l xl:flex"
    >
      <div
        key={conversationId}
        className="sender-details min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 text-[13px]"
      >
        <div>
          <div className="mb-3 flex items-center gap-3">
            <Avatar className="size-14">
              {avatar && <AvatarImage src={avatar} />}
              <AvatarFallback className="bg-cyan-100 text-lg font-semibold text-cyan-950 dark:bg-cyan-950 dark:text-cyan-100">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 wrap-anywhere">
              <h3 className="font-heading text-[17px] leading-tight font-semibold">
                {name}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          {tag}
        </div>
        <dl className="divide-y border-y">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-3 py-2"
            >
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium wrap-anywhere tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {phone && (
          <section>
            <h4 className="mb-3 font-semibold">Contact</h4>
            <a
              className="flex items-center gap-2 wrap-anywhere text-muted-foreground hover:text-foreground"
              href={`tel:${phone.replace(/[^+\d]/g, "")}`}
            >
              <Smartphone aria-hidden className="size-4 shrink-0" />
              {phone}
            </a>
          </section>
        )}
        {children}
      </div>
      {href && (
        <div
          key={conversationId + "-profile"}
          className="sender-profile p-5 pt-3"
        >
          <Button asChild variant="outline" className="w-full rounded-full">
            <Link href={href}>View profile</Link>
          </Button>
        </div>
      )}
    </aside>
  )
}

type Session = {
  id: string
  session_number: number
  starts_at: string
  status: string
}

export function TrainingBrief({
  contact,
  role,
  userId,
  name,
}: {
  contact: MessageContact
  role: MessagingRole
  userId: string
  name: string
}) {
  const [details, setDetails] = useState<{
    phone?: string
    sessions: Session[]
    count: number | null
  } | null>(null)
  const partner = contact.partner_id
  const trainer = role === "pt"
  useEffect(() => {
    const screen = window.matchMedia("(min-width: 1280px)")
    let cancelled = false
    async function load() {
      if (!screen.matches) return
      screen.removeEventListener("change", load)
      const db = createClient()
      const [profile, history] = await Promise.all([
        db.from("users").select("phone").eq("id", partner).limit(1),
        db
          .from("membership_pt_sessions")
          .select("id,session_number,starts_at,status", { count: "exact" })
          .eq("member_id", trainer ? partner : userId)
          .eq("pt_id", trainer ? userId : partner)
          .lte("starts_at", new Date().toISOString())
          .order("starts_at", { ascending: false })
          .limit(2),
      ])
      if (!cancelled)
        setDetails({
          phone: profile.data?.[0]?.phone,
          sessions: history.data ?? [],
          count: history.count,
        })
    }
    screen.addEventListener("change", load)
    void load()
    return () => {
      cancelled = true
      screen.removeEventListener("change", load)
    }
  }, [partner, trainer, userId])
  return (
    <SenderBrief
      conversationId={partner}
      name={name}
      subtitle={trainer ? "Member" : "Personal trainer"}
      avatar={contact.partner_avatar_url}
      tag={
        <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
          {contact.can_send ? "Assigned" : "Read only"}
        </span>
      }
      phone={details?.phone}
      rows={[
        ["Past sessions", details?.count ?? "—"],
        ["Last message", contact.last_at ? briefDate(contact.last_at) : "—"],
      ]}
      href={trainer ? `/members/${partner}` : `/trainers/${partner}`}
    >
      {details && details.sessions.length > 0 && (
        <section>
          <h4 className="mb-3 font-semibold">Recent sessions</h4>
          <ul className="divide-y">
            {details.sessions.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-1 py-2"
              >
                <div>
                  <p className="font-semibold">Session #{s.session_number}</p>
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={s.starts_at}
                  >
                    {briefDate(s.starts_at)}
                  </time>
                </div>
                <StatusBadge status={s.status} showDot />
              </li>
            ))}
          </ul>
        </section>
      )}
    </SenderBrief>
  )
}
