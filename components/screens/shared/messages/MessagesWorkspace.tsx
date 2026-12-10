"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import {
  ArrowLeft,
  ArrowUpRight,
  MessagesSquare,
  RotateCw,
  Search,
  SendHorizontal,
} from "lucide-react"

import { ThreadSkeleton } from "@/components/loading/PageSkeletons"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  MESSAGE_MAX_LENGTH,
  notifyMessagesChanged,
  ownColumn,
  partnerIdOf,
  type ChatMessage,
  type MessageContact,
  type MessagingRole,
} from "@/lib/messages"
import { normalizeSearchText } from "@/lib/search"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

type LocalMessage = ChatMessage & {
  /** Set while a message typed here is on its way, or after it failed. */
  localStatus?: "sending" | "failed"
}

type Thread = {
  status: "ready" | "error"
  messages: LocalMessage[]
  hasMore: boolean
  loadingMore?: boolean
}

type Filter = "all" | "unread"

const PAGE_SIZE = 50
const NO_MESSAGES: LocalMessage[] = []
/** Messages from one sender this close together share a bubble group. */
const GROUP_GAP_MS = 5 * 60 * 1000
let nextLocalId = 0
let nextChannelId = 0

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
})
const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short" })
const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
})
const dayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "short",
  day: "numeric",
})

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function daysAgo(value: string) {
  const today = startOfDay(new Date()).getTime()
  const day = startOfDay(new Date(value)).getTime()
  return Math.round((today - day) / 86_400_000)
}

/** Chat-style stamp for the inbox: time today, then weekday, then date. */
function formatListTime(value: string) {
  const days = daysAgo(value)
  const date = new Date(value)

  if (days <= 0) return timeFormat.format(date)
  if (days === 1) return "Yesterday"
  if (days < 7) return weekdayFormat.format(date)
  return shortDateFormat.format(date)
}

function formatDayLabel(value: string) {
  const days = daysAgo(value)

  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  return dayFormat.format(new Date(value))
}

function initialsOf(name: string | null) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? [parts[0], parts.at(-1)] : parts

  return (
    letters
      .map((part) => part?.[0] ?? "")
      .join("")
      .toUpperCase() || "?"
  )
}

function displayName(contact: MessageContact) {
  return contact.partner_name?.trim() || "Unnamed"
}

function byLatest(first: MessageContact, second: MessageContact) {
  const firstAt = first.last_at ? Date.parse(first.last_at) : 0
  const secondAt = second.last_at ? Date.parse(second.last_at) : 0

  return (
    secondAt - firstAt || displayName(first).localeCompare(displayName(second))
  )
}

type ThreadPage = { page: ChatMessage[] | null; error: string | null }

/** One page of a conversation, oldest first. */
async function fetchThreadPage(
  supabase: ReturnType<typeof createClient>,
  role: MessagingRole,
  userId: string,
  partnerId: string,
  before?: string
): Promise<ThreadPage> {
  const request = supabase
    .from("pt_member_messages")
    .select("id,member_id,pt_id,sender_id,body,created_at,read_at")
    .eq(ownColumn(role), userId)
    .eq(role === "pt" ? "member_id" : "pt_id", partnerId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE)
  const { data, error } = await (before
    ? request.lt("created_at", before)
    : request)

  return error
    ? { page: null, error: error.message }
    : { page: (data as unknown as ChatMessage[]).reverse(), error: null }
}

function byCreated(first: ChatMessage, second: ChatMessage) {
  return Date.parse(first.created_at) - Date.parse(second.created_at)
}

/**
 * Adds or replaces a message. A message from this user that arrives over
 * Realtime takes the place of the copy still marked as sending.
 */
function upsertMessage(
  messages: LocalMessage[],
  message: ChatMessage,
  replaceId?: string
) {
  const withoutDuplicate = messages.filter(
    (item) => item.id !== message.id && item.id !== replaceId
  )
  const pendingIndex = replaceId
    ? -1
    : withoutDuplicate.findIndex(
        (item) =>
          item.localStatus === "sending" &&
          item.sender_id === message.sender_id &&
          item.body === message.body
      )

  if (pendingIndex >= 0) withoutDuplicate.splice(pendingIndex, 1)

  return [...withoutDuplicate, message].sort(byCreated)
}

interface MessagesWorkspaceProps {
  userId: string
  role: MessagingRole
  initialContacts: MessageContact[]
  loadError: string | null
}

export function MessagesWorkspace({
  userId,
  role,
  initialContacts,
  loadError,
}: MessagesWorkspaceProps) {
  const pathname = usePathname()
  // The open conversation lives in the URL (?with=), so links can open it.
  const selectedId = useSearchParams().get("with")
  const [contacts, setContacts] = useState(() =>
    [...initialContacts].sort(byLatest)
  )
  const [threads, setThreads] = useState<Record<string, Thread>>({})
  // Conversations whose first page was already asked for.
  const requestedThreads = useRef(new Set<string>())
  const [filter, setFilter] = useState<Filter>("all")
  const [query, setQuery] = useState("")

  const selected =
    contacts.find((contact) => contact.partner_id === selectedId) ?? null
  const unreadTotal = contacts.reduce(
    (total, contact) => total + contact.unread_count,
    0
  )
  const terms = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean)
  const visibleContacts = contacts.filter((contact) => {
    if (filter === "unread" && !contact.unread_count) return false
    const haystack = normalizeSearchText(
      `${displayName(contact)} ${contact.last_body ?? ""}`
    )
    return terms.every((term) => haystack.includes(term))
  })

  function updateContact(
    partnerId: string,
    update: (contact: MessageContact) => MessageContact
  ) {
    setContacts((current) =>
      current
        .map((contact) =>
          contact.partner_id === partnerId ? update(contact) : contact
        )
        .sort(byLatest)
    )
  }

  function updateThread(partnerId: string, update: (thread: Thread) => Thread) {
    setThreads((current) => {
      const thread = current[partnerId]
      return thread ? { ...current, [partnerId]: update(thread) } : current
    })
  }

  async function refreshContacts() {
    const { data, error } = await createClient().rpc("get_message_contacts")
    if (error || !data) return []

    const next = ([...data] as unknown as MessageContact[]).sort(byLatest)
    setContacts(next)
    return next
  }

  async function markRead(partnerId: string) {
    updateContact(partnerId, (contact) => ({ ...contact, unread_count: 0 }))
    const { error } = await createClient().rpc("mark_pt_member_messages_read", {
      p_partner_id: partnerId,
    })
    if (!error) notifyMessagesChanged()
  }

  function applyThreadPage(
    partnerId: string,
    { page, error }: ThreadPage,
    before?: string
  ) {
    setThreads((current) => {
      if (!page) {
        return {
          ...current,
          [partnerId]: before
            ? { ...current[partnerId], loadingMore: false }
            : { status: "error", messages: [], hasMore: false },
        }
      }

      const existing = before ? (current[partnerId]?.messages ?? []) : []
      const merged = page.reduce(
        (messages, message) => upsertMessage(messages, message),
        existing
      )

      return {
        ...current,
        [partnerId]: {
          status: "ready",
          messages: merged,
          hasMore: page.length === PAGE_SIZE,
          loadingMore: false,
        },
      }
    })

    return !error
  }

  async function loadThread(partnerId: string, before?: string) {
    requestedThreads.current.add(partnerId)
    const result = await fetchThreadPage(
      createClient(),
      role,
      userId,
      partnerId,
      before
    )
    applyThreadPage(partnerId, result, before)
  }

  function selectContact(partnerId: string | null) {
    window.history.replaceState(
      null,
      "",
      partnerId ? `${pathname}?with=${encodeURIComponent(partnerId)}` : pathname
    )
  }

  function openContact(partnerId: string) {
    selectContact(partnerId)
    if (!requestedThreads.current.has(partnerId)) void loadThread(partnerId)

    const contact = contacts.find((item) => item.partner_id === partnerId)
    if (contact?.unread_count) void markRead(partnerId)
  }

  const openId = selected?.partner_id

  const finishOpening = useEffectEvent(
    (partnerId: string, result: ThreadPage) => {
      applyThreadPage(partnerId, result)
      const contact = contacts.find((item) => item.partner_id === partnerId)
      if (partnerId === openId && contact?.unread_count)
        void markRead(partnerId)
    }
  )

  // A link such as /messages?with=… opens its conversation on arrival.
  useEffect(() => {
    if (!openId || requestedThreads.current.has(openId)) return

    requestedThreads.current.add(openId)
    void fetchThreadPage(createClient(), role, userId, openId).then((result) =>
      finishOpening(openId, result)
    )
  }, [openId, role, userId])

  const onRealtimeMessage = useEffectEvent((message: ChatMessage) => {
    const partnerId = partnerIdOf(message, role)
    const fromPartner = message.sender_id === partnerId
    const isOpen =
      partnerId === openId && document.visibilityState === "visible"

    if (!contacts.some((contact) => contact.partner_id === partnerId)) {
      void refreshContacts()
      return
    }

    updateThread(partnerId, (thread) => ({
      ...thread,
      messages: upsertMessage(thread.messages, message),
    }))
    updateContact(partnerId, (contact) => {
      const isNewer =
        !contact.last_at ||
        Date.parse(message.created_at) >= Date.parse(contact.last_at)

      return {
        ...contact,
        last_body: isNewer ? message.body : contact.last_body,
        last_sender_id: isNewer ? message.sender_id : contact.last_sender_id,
        last_at: isNewer ? message.created_at : contact.last_at,
        unread_count:
          fromPartner && !isOpen
            ? contact.unread_count + 1
            : contact.unread_count,
      }
    })

    if (fromPartner && isOpen) void markRead(partnerId)
  })

  const onRealtimeUpdate = useEffectEvent((message: ChatMessage) => {
    updateThread(partnerIdOf(message, role), (thread) => ({
      ...thread,
      messages: thread.messages.map((item) =>
        item.id === message.id ? { ...item, read_at: message.read_at } : item
      ),
    }))
  })

  // Catch up after the tab was in the background.
  const onFocus = useEffectEvent(async () => {
    if (openId && threads[openId]) void loadThread(openId)

    const next = await refreshContacts()
    const open = next.find((contact) => contact.partner_id === openId)
    if (open?.unread_count) void markRead(open.partner_id)
  })

  useEffect(() => {
    if (loadError) return

    const supabase = createClient()
    const rowFilter = `${ownColumn(role)}=eq.${userId}`
    const channel = supabase
      .channel(`messages:${userId}:${++nextChannelId}`)
      .on<ChatMessage>(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "pt_member_messages",
          filter: rowFilter,
        },
        ({ new: message }) => onRealtimeMessage(message)
      )
      .on<ChatMessage>(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pt_member_messages",
          filter: rowFilter,
        },
        ({ new: message }) => onRealtimeUpdate(message)
      )
      .subscribe()

    const handleFocus = () => void onFocus()
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void onFocus()
    }
    window.addEventListener("focus", handleFocus)
    document.addEventListener("visibilitychange", handleVisibility)

    return () => {
      window.removeEventListener("focus", handleFocus)
      document.removeEventListener("visibilitychange", handleVisibility)
      void supabase.removeChannel(channel)
    }
  }, [loadError, role, userId])

  async function sendMessage(
    partnerId: string,
    body: string,
    retryOf?: string
  ) {
    const localId = `local-${++nextLocalId}`
    const now = new Date().toISOString()
    const local: LocalMessage = {
      id: localId,
      member_id: role === "member" ? userId : partnerId,
      pt_id: role === "pt" ? userId : partnerId,
      sender_id: userId,
      body,
      created_at: now,
      read_at: null,
      localStatus: "sending",
    }

    updateThread(partnerId, (thread) => ({
      ...thread,
      messages: [
        ...thread.messages.filter((item) => item.id !== retryOf),
        local,
      ],
    }))

    const { data, error } = await createClient().rpc("send_pt_member_message", {
      p_partner_id: partnerId,
      p_body: body,
    })

    if (error || !data) {
      updateThread(partnerId, (thread) => ({
        ...thread,
        messages: thread.messages.map((item) =>
          item.id === localId ? { ...item, localStatus: "failed" } : item
        ),
      }))
      return
    }

    const sent = data as unknown as ChatMessage
    updateThread(partnerId, (thread) => ({
      ...thread,
      messages: upsertMessage(thread.messages, sent, localId),
    }))
    updateContact(partnerId, (contact) => ({
      ...contact,
      last_body: sent.body,
      last_sender_id: sent.sender_id,
      last_at: sent.created_at,
    }))
  }

  if (loadError) {
    return (
      <div className="rounded-card bg-card p-6 shadow-card">
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessagesSquare />
            </EmptyMedia>
            <EmptyTitle>Messages couldn’t be loaded</EmptyTitle>
            <EmptyDescription>{loadError}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  const thread = selected ? threads[selected.partner_id] : undefined

  return (
    <section
      aria-label="Messages"
      className="grid h-[calc(100svh-19.5rem)] min-h-[26rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-card bg-card shadow-card md:h-[calc(100svh-15.5rem)] md:min-h-[34rem] lg:grid-cols-[22rem_minmax(0,1fr)]"
    >
      <div
        className={cn(
          "flex min-h-0 flex-col border-border/70 lg:border-r",
          selected && "max-lg:hidden"
        )}
      >
        <div className="flex flex-col gap-3 border-b border-border/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-base font-semibold">Inbox</h2>
            {unreadTotal ? (
              <span className="rounded-full bg-foreground/[0.06] px-2.5 py-1 text-xs font-semibold tabular-nums">
                {unreadTotal} unread
              </span>
            ) : null}
          </div>
          <div
            role="group"
            aria-label="Show conversations"
            className="grid grid-cols-2 rounded-full bg-foreground/[0.05] p-1"
          >
            {(["all", "unread"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className="rounded-full py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
              >
                {value === "all" ? "All" : "Unread"}
              </button>
            ))}
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search people or messages"
              aria-label="Search conversations"
            />
          </InputGroup>
        </div>

        {contacts.length ? (
          visibleContacts.length ? (
            <ul
              aria-label="Conversations"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
            >
              {visibleContacts.map((contact) => (
                <li key={contact.partner_id}>
                  <ContactRow
                    contact={contact}
                    userId={userId}
                    isSelected={contact.partner_id === selected?.partner_id}
                    onSelect={() => openContact(contact.partner_id)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {filter === "unread" && !terms.length
                ? "You’re all caught up."
                : "No conversations match your search."}
            </p>
          )
        ) : (
          <Empty className="flex-1 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessagesSquare />
              </EmptyMedia>
              <EmptyTitle>No conversations yet</EmptyTitle>
              <EmptyDescription>
                {role === "pt"
                  ? "Members appear here once they accept you as their trainer."
                  : "Once you accept a trainer for a PT plan, you can message them here."}
              </EmptyDescription>
            </EmptyHeader>
            {role === "member" ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/trainers">Browse trainers</Link>
              </Button>
            ) : null}
          </Empty>
        )}
      </div>

      <div
        className={cn(
          "flex min-h-0 min-w-0 flex-col",
          !selected && "max-lg:hidden"
        )}
      >
        {selected ? (
          <Conversation
            key={selected.partner_id}
            contact={selected}
            role={role}
            userId={userId}
            thread={thread}
            onBack={() => selectContact(null)}
            onRetryLoad={() => void loadThread(selected.partner_id)}
            onLoadEarlier={(before) => {
              updateThread(selected.partner_id, (current) => ({
                ...current,
                loadingMore: true,
              }))
              void loadThread(selected.partner_id, before)
            }}
            onSend={(body, retryOf) =>
              void sendMessage(selected.partner_id, body, retryOf)
            }
          />
        ) : (
          <Empty className="flex-1 border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessagesSquare />
              </EmptyMedia>
              <EmptyTitle>Pick a conversation</EmptyTitle>
              <EmptyDescription>
                Choose someone from your inbox to read and reply.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </section>
  )
}

function ContactAvatar({
  contact,
  className,
}: {
  contact: MessageContact
  className?: string
}) {
  return (
    <Avatar className={cn("size-10", className)}>
      {contact.partner_avatar_url ? (
        <AvatarImage src={contact.partner_avatar_url} alt="" />
      ) : null}
      <AvatarFallback className="text-xs font-semibold">
        {initialsOf(contact.partner_name)}
      </AvatarFallback>
    </Avatar>
  )
}

function ContactRow({
  contact,
  userId,
  isSelected,
  onSelect,
}: {
  contact: MessageContact
  userId: string
  isSelected: boolean
  onSelect: () => void
}) {
  const unread = contact.unread_count > 0
  const preview = contact.last_body
    ? `${contact.last_sender_id === userId ? "You: " : ""}${contact.last_body}`
    : contact.can_send
      ? "Say hello"
      : "No messages"

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isSelected ? "true" : undefined}
      className="group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors outline-none hover:bg-foreground/[0.04] focus-visible:ring-3 focus-visible:ring-ring/40 aria-[current=true]:bg-foreground/[0.06]"
    >
      <span className="relative shrink-0">
        <ContactAvatar contact={contact} />
        {unread ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -left-0.5 size-3 animate-pop rounded-full bg-primary ring-2 ring-card"
          />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              unread ? "font-semibold" : "font-medium"
            )}
          >
            {displayName(contact)}
          </span>
          {contact.last_at ? (
            <time
              dateTime={contact.last_at}
              className={cn(
                "shrink-0 text-xs tabular-nums",
                unread
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {formatListTime(contact.last_at)}
            </time>
          ) : null}
        </span>
        <span className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-[13px]",
              unread ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {preview}
          </span>
          {unread ? (
            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
              {contact.unread_count > 99 ? "99+" : contact.unread_count}
            </span>
          ) : null}
        </span>
        {unread ? (
          <span className="sr-only">, {contact.unread_count} unread</span>
        ) : null}
      </span>
    </button>
  )
}

type MessageGroup = {
  key: string
  mine: boolean
  messages: LocalMessage[]
  day: string | null
}

function groupMessages(messages: LocalMessage[], userId: string) {
  const groups: MessageGroup[] = []
  let lastDay = ""

  for (const message of messages) {
    const day = startOfDay(new Date(message.created_at)).toISOString()
    const previous = groups.at(-1)
    const previousMessage = previous?.messages.at(-1)
    const mine = message.sender_id === userId
    const continues =
      previous &&
      previousMessage &&
      day === lastDay &&
      previous.mine === mine &&
      Date.parse(message.created_at) - Date.parse(previousMessage.created_at) <
        GROUP_GAP_MS

    if (continues) {
      previous.messages.push(message)
    } else {
      groups.push({
        key: message.id,
        mine,
        messages: [message],
        day: day === lastDay ? null : message.created_at,
      })
    }

    lastDay = day
  }

  return groups
}

function Conversation({
  contact,
  role,
  userId,
  thread,
  onBack,
  onRetryLoad,
  onLoadEarlier,
  onSend,
}: {
  contact: MessageContact
  role: MessagingRole
  userId: string
  thread: Thread | undefined
  onBack: () => void
  onRetryLoad: () => void
  onLoadEarlier: (before: string) => void
  onSend: (body: string, retryOf?: string) => void
}) {
  const [draft, setDraft] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const previous = useRef({ count: 0, firstId: "", height: 0 })
  const name = displayName(contact)
  const messages = thread?.messages ?? NO_MESSAGES
  const groups = groupMessages(messages, userId)
  const lastMine = messages.findLast(
    (message) => message.sender_id === userId && !message.localStatus
  )
  const trimmed = draft.trim()
  const tooLong = draft.length > MESSAGE_MAX_LENGTH
  const profileHref =
    role === "pt"
      ? `/members/${contact.partner_id}`
      : `/trainers/${contact.partner_id}`

  // Stay pinned to the newest message unless the reader scrolled up. Loading
  // earlier messages keeps the current view in place.
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return

    const before = previous.current
    const added = messages.length - before.count
    const firstId = messages[0]?.id ?? ""
    const prepended = before.count > 0 && firstId !== before.firstId

    if (added > 0 && prepended && !stickToBottom.current) {
      // Earlier messages were added above: keep what the reader sees still.
      scroller.scrollTop += scroller.scrollHeight - before.height
    } else if (
      added > 0 &&
      (stickToBottom.current || messages.at(-1)?.sender_id === userId)
    ) {
      scroller.scrollTop = scroller.scrollHeight
    }

    previous.current = {
      count: messages.length,
      firstId,
      height: scroller.scrollHeight,
    }
  }, [messages, userId])

  function submit(event?: FormEvent) {
    event?.preventDefault()
    if (!trimmed || tooLong || !contact.can_send) return
    onSend(trimmed)
    setDraft("")
    stickToBottom.current = true
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      submit(event)
    }
  }

  return (
    <>
      <header className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="Back to inbox"
          className="-ml-1 lg:hidden"
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        <ContactAvatar contact={contact} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-sm font-semibold">{name}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {role === "pt" ? "Your client" : "Your trainer"}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={profileHref}>
            {role === "pt" ? "Client" : "Trainer"}
            <span className="sr-only"> profile for {name}</span>
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </header>

      <div
        ref={scrollRef}
        onScroll={(event) => {
          const target = event.currentTarget
          stickToBottom.current =
            target.scrollHeight - target.scrollTop - target.clientHeight < 120
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6"
      >
        {!thread ? (
          <div role="status" className="flex h-full flex-col justify-end">
            <span className="sr-only">Loading messages</span>
            <ThreadSkeleton />
          </div>
        ) : thread.status === "error" ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
            Messages couldn’t be loaded.
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetryLoad}
            >
              <RotateCw aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : messages.length ? (
          <div
            role="log"
            aria-label={`Conversation with ${name}`}
            className="flex flex-col gap-3"
          >
            {thread.hasMore ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-center"
                disabled={thread.loadingMore}
                onClick={() => onLoadEarlier(messages[0].created_at)}
              >
                {thread.loadingMore ? <Spinner /> : null}
                Load earlier messages
              </Button>
            ) : null}
            {groups.map((group) => (
              <div key={group.key} className="flex flex-col gap-1">
                {group.day ? (
                  <p className="my-2 self-center rounded-full bg-foreground/[0.05] px-3 py-1 text-xs font-medium text-muted-foreground">
                    {formatDayLabel(group.day)}
                  </p>
                ) : null}
                {group.messages.map((message, index) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    mine={group.mine}
                    first={index === 0}
                    last={index === group.messages.length - 1}
                    seen={message.id === lastMine?.id && !!message.read_at}
                    onRetry={() => onSend(message.body, message.id)}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <ContactAvatar contact={contact} className="size-14" />
            <p className="mt-2 text-sm font-semibold">{name}</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              {contact.can_send
                ? `Start the conversation — ask about sessions, goals or anything else.`
                : "No messages yet."}
            </p>
          </div>
        )}
      </div>

      {contact.can_send ? (
        <form
          onSubmit={submit}
          className="flex items-end gap-2 border-t border-border/70 p-3"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder={`Message ${name}`}
              aria-label={`Message ${name}`}
              aria-invalid={tooLong || undefined}
              aria-describedby={tooLong ? "message-length" : undefined}
              className="max-h-40 min-h-11 resize-none rounded-[1.375rem] bg-background/60 py-2.5"
            />
            {draft.length > MESSAGE_MAX_LENGTH - 200 ? (
              <p
                id="message-length"
                className={cn(
                  "px-3 text-xs tabular-nums",
                  tooLong ? "text-destructive" : "text-muted-foreground"
                )}
              >
                {draft.length}/{MESSAGE_MAX_LENGTH}
              </p>
            ) : null}
          </div>
          <Button
            type="submit"
            size="icon"
            disabled={!trimmed || tooLong}
            aria-label="Send message"
            className="size-11 shrink-0 rounded-full"
          >
            <SendHorizontal aria-hidden="true" />
          </Button>
        </form>
      ) : (
        <p className="border-t border-border/70 px-4 py-3 text-center text-sm text-muted-foreground">
          {role === "pt"
            ? "This member is no longer assigned to you, so new messages are off."
            : "This trainer is no longer assigned to you, so new messages are off."}
        </p>
      )}
    </>
  )
}

function MessageBubble({
  message,
  mine,
  first,
  last,
  seen,
  onRetry,
}: {
  message: LocalMessage
  mine: boolean
  first: boolean
  last: boolean
  seen: boolean
  onRetry: () => void
}) {
  const failed = message.localStatus === "failed"
  const sending = message.localStatus === "sending"

  return (
    <div
      className={cn(
        "flex max-w-[min(34rem,85%)] flex-col gap-1",
        mine ? "items-end self-end" : "items-start self-start",
        first && "animate-rise-sm"
      )}
    >
      <p
        className={cn(
          "rounded-[1.25rem] px-3.5 py-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap transition-opacity",
          mine
            ? "bg-primary text-primary-foreground"
            : "bg-foreground/[0.06] text-foreground",
          mine && !first && "rounded-tr-md",
          mine && !last && "rounded-br-md",
          !mine && !first && "rounded-tl-md",
          !mine && !last && "rounded-bl-md",
          sending && "opacity-60",
          failed && "bg-destructive/10 text-destructive"
        )}
      >
        {message.body}
      </p>
      {failed ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 rounded-full px-1 text-xs font-semibold text-destructive outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <RotateCw aria-hidden="true" className="size-3" />
          Not sent. Try again
        </button>
      ) : last ? (
        <p className="px-1 text-[11px] text-muted-foreground tabular-nums">
          {sending ? (
            "Sending…"
          ) : (
            <>
              <time dateTime={message.created_at}>
                {timeFormat.format(new Date(message.created_at))}
              </time>
              {seen ? " · Seen" : null}
            </>
          )}
        </p>
      ) : null}
    </div>
  )
}
