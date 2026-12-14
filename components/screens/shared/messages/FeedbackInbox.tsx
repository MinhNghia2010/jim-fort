"use client"

import { ConversationList } from "./ConversationList"

import Link from "next/link"
import { SenderBrief, briefDate } from "./SenderBrief"
import { Fragment, useState } from "react"
import { ArrowLeft, ArrowUpRight, MessageSquare, Search } from "lucide-react"
import { respondFacilityFeedback } from "@/app/(main)/manager-actions"
import { ChartSegment } from "@/components/ChartSegment"
import { ManagerActionForm } from "@/components/screens/manager/ManagerActionForm"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Textarea } from "@/components/ui/textarea"
import { normalizeSearchText } from "@/lib/search"
import { cn } from "@/lib/utils"

export type FeedbackThread = {
  id: string
  subject: string
  message: string
  createdAt: string
  managerResponse: string | null
  respondedAt: string | null
  responderName?: string | null
  memberId?: string
  memberAvatar?: string | null
  memberPhone?: string
  facilityId?: string
  facilityPhone?: string | null
  memberName?: string
  facilityName?: string
  status: string
  rating: number | null
}
type Viewer = "owner" | "manager" | "member"
const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
})
const stamp = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

export function FeedbackExchange({
  item,
  viewer,
}: {
  item: FeedbackThread
  viewer: Viewer
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(item.managerResponse ?? "")
  const member = viewer === "member"
  const entries = [
    {
      body: item.message,
      who: member ? "You" : item.memberName,
      at: item.createdAt,
      mine: member,
    },
    {
      body: item.managerResponse,
      who: item.responderName || "Manager",
      at: item.respondedAt,
      mine: !member,
    },
  ]
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
        <p className="conversation-day">
          {date.format(new Date(item.createdAt))}
        </p>
        {entries.map(
          ({ body, who, at, mine }, index) =>
            body && (
              <Fragment key={index}>
                {index === 1 &&
                  at &&
                  date.format(new Date(at)) !==
                    date.format(new Date(item.createdAt)) && (
                    <p className="conversation-day">
                      {date.format(new Date(at))}
                    </p>
                  )}
                <div
                  style={{ animationDelay: `${index * 45}ms` }}
                  className={cn(
                    "conversation-group flex max-w-[min(85%,540px)] flex-col gap-1",
                    mine ? "items-end self-end" : "items-start"
                  )}
                >
                  <p className="conversation-bubble" data-mine={mine}>
                    {body}
                  </p>
                  <p className="px-1 text-xs wrap-anywhere text-muted-foreground">
                    {who}
                    {at && (
                      <>
                        {" "}
                        ·{" "}
                        <time dateTime={at}>{stamp.format(new Date(at))}</time>
                      </>
                    )}
                  </p>
                </div>
              </Fragment>
            )
        )}
        {!item.managerResponse && viewer !== "manager" && (
          <p className="text-center text-xs text-muted-foreground">
            Waiting for a manager response
          </p>
        )}
      </div>
      {viewer === "manager" && (
        <div className="border-t p-3">
          {item.managerResponse && !editing ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
            >
              Edit response
            </Button>
          ) : (
            <ManagerActionForm
              key={item.respondedAt}
              action={respondFacilityFeedback}
              submitLabel={
                item.managerResponse ? "Update response" : "Send response"
              }
              pendingLabel="Sending"
              successMessage="Feedback response saved"
              secondaryAction={
                editing ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setDraft(item.managerResponse ?? "")
                      setEditing(false)
                    }}
                  >
                    Cancel
                  </Button>
                ) : undefined
              }
            >
              <input type="hidden" name="feedbackId" value={item.id} />
              <Textarea
                name="managerResponse"
                required
                aria-label="Manager response"
                placeholder="Write a response…"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="max-h-32 min-h-16 resize-none"
              />
            </ManagerActionForm>
          )}
        </div>
      )}
    </>
  )
}

const filters = ["All", "Waiting", "Replied"] as const
export function FeedbackInbox({
  items,
  viewer,
}: {
  items: readonly FeedbackThread[]
  viewer: Viewer
}) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<(typeof filters)[number]>("All")
  const [selected, setSelected] = useState<string | null>(null)
  const member = viewer === "member"
  const term = normalizeSearchText(query.trim())
  const results = items.filter(
    (i) =>
      (filter === "All" ||
        Boolean(i.managerResponse) === (filter === "Replied")) &&
      normalizeSearchText(
        [
          i.memberName,
          i.facilityName,
          i.subject,
          i.message,
          i.managerResponse,
        ].join(" ")
      ).includes(term)
  )
  const current = results.find((i) => i.id === selected)
  const item = current ?? results[0]
  const related = item
    ? items.filter((row) =>
        member
          ? item.facilityId && row.facilityId === item.facilityId
          : item.memberId && row.memberId === item.memberId
      )
    : []
  const name = (i: FeedbackThread) =>
    member ? i.facilityName || "Jim Fort" : i.memberName || "Member"
  return (
    <section aria-label="Feedback inbox" className="conversations">
      <div
        className={cn("flex flex-col lg:border-r", current && "max-lg:hidden")}
      >
        <div className="grid gap-3 border-b p-4">
          <h2 className="flex items-center justify-between font-heading text-base font-semibold">
            Inbox{" "}
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
              {results.length}
            </span>
          </h2>
          <ChartSegment
            label="Filter feedback"
            options={filters}
            value={filter}
            onChange={setFilter}
          />
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label="Search feedback"
              placeholder="Search feedback"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </InputGroup>
        </div>
        <ConversationList>
          {results.map((i, index) => (
            <li
              style={{ animationDelay: `${Math.min(index, 8) * 28}ms` }}
              key={i.id}
            >
              <button
                type="button"
                aria-current={i === item}
                onClick={() => setSelected(i.id)}
                className="flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-muted"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
                  {name(i)
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase()}
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="flex items-center gap-2">
                    <b className="flex-1 truncate text-sm font-semibold">
                      {name(i)}
                    </b>
                    <time className="text-xs text-muted-foreground">
                      {date.format(new Date(i.createdAt))}
                    </time>
                  </span>
                  <span className="truncate text-[13px] font-medium">
                    {i.subject}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {i.managerResponse || i.message}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!item && (
            <li className="p-5 text-center text-sm text-muted-foreground">
              {items.length ? "No matching feedback" : "No feedback yet"}
            </li>
          )}
        </ConversationList>
      </div>
      <div className={cn("flex flex-col", !current && "max-lg:hidden")}>
        {item ? (
          <>
            <header className="flex min-h-[70px] shrink-0 items-center gap-2 border-b p-4">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Back to inbox"
                className="lg:hidden"
                onClick={() => setSelected(null)}
              >
                <ArrowLeft />
              </Button>
              <div className="min-w-0 flex-1">
                <h2 className="max-h-20 overflow-y-auto text-[15px] font-semibold wrap-anywhere">
                  {item.subject}
                </h2>
                <p className="truncate text-xs text-muted-foreground">
                  {name(item)}
                </p>
              </div>
              {!member && (
                <Button asChild variant="outline" size="icon">
                  <Link
                    href={`/feedback/${item.id}`}
                    aria-label="Feedback details"
                  >
                    <ArrowUpRight />
                  </Link>
                </Button>
              )}
            </header>
            <div className="flex items-center gap-3 px-4 pt-3 xl:hidden">
              <StatusBadge status={item.status} showDot />
              {item.rating && <span className="text-xs">{item.rating}/5</span>}
            </div>
            <FeedbackExchange
              key={item.id + item.respondedAt}
              item={item}
              viewer={viewer}
            />
          </>
        ) : (
          <div className="m-auto text-center text-sm text-muted-foreground">
            <MessageSquare className="mx-auto mb-2" />{" "}
            {items.length
              ? "No matching conversations"
              : "Feedback and replies will appear here."}
          </div>
        )}
      </div>
      {item && (
        <SenderBrief
          conversationId={item.id}
          name={name(item)}
          subtitle={member ? "Facility" : item.facilityName || "Member"}
          avatar={item.memberAvatar}
          tag={<StatusBadge status={item.status} showDot />}
          rows={[
            ["Rating", item.rating ? item.rating + "/5" : "Not rated"],
            ["Submitted", briefDate(item.createdAt)],
            [
              "Replied",
              item.respondedAt ? briefDate(item.respondedAt) : "Waiting",
            ],
          ]}
          phone={
            member
              ? item.facilityPhone
              : item.memberPhone === "No phone number"
                ? null
                : item.memberPhone
          }
          href={
            !member && item.memberId ? "/members/" + item.memberId : undefined
          }
        >
          {related.length > 0 && (
            <section>
              <h4 className="mb-3 font-semibold">Recent feedback</h4>
              <ul className="divide-y">
                {related.slice(0, 3).map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("")
                        setFilter("All")
                        setSelected(row.id)
                      }}
                      className="grid w-full gap-1 py-2 text-left hover:text-primary"
                    >
                      <span className="truncate font-semibold">
                        {row.subject}
                      </span>
                      <span className="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
                        {briefDate(row.createdAt)}
                        <StatusBadge status={row.status} showDot />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </SenderBrief>
      )}
    </section>
  )
}
