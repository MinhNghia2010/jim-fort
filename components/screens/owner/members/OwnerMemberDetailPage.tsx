import Link from "next/link"
import { MessagesSquare, Pencil, SearchX } from "lucide-react"
import { MemberHistory } from "./MemberHistory"
import { CopyPhone, MemberSpend } from "./MemberProfileControls"
import {
  getMemberDetailData,
  type MemberDetailData,
  type MemberDetailSubscription,
} from "@/app/(main)/members/data"
import { cancelMemberPlan } from "@/app/(main)/members/actions"
import { DeleteConfirmationButton } from "@/components/DeleteConfirmationButton"
import { PageShell } from "@/components/PageShell"
import { MetricStrip } from "@/components/MetricStrip"
import { StatusBadge } from "@/components/StatusBadge"
import { getScheduleSessionStatus } from "@/lib/features/shared/schedule/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
interface OwnerMemberDetailPageProps {
  memberId: string
  showSessionsLink?: boolean
  canEdit?: boolean
  canDelete?: boolean
  /** Shows a Message button, for trainers viewing their client. */
  canMessage?: boolean
}

const statusLabels = {
  pending_pt_setup: "Pending PT setup",
  pending_payment: "Pending payment",
  active: "Active",
  expired: "Expired",
  cancelled: "Cancelled",
} as const

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
})

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

function formatDate(value: string | null) {
  return value ? dateFormatter.format(new Date(value)) : "Not recorded"
}

function formatDateTime(value: string | null) {
  return value ? dateTimeFormatter.format(new Date(value)) : "Not recorded"
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "M"
  )
}

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
})

function getSpending(member: MemberDetailData) {
  const now = new Date()
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now)
  const year = Number(parts.find((part) => part.type === "year")?.value)
  const month = Number(parts.find((part) => part.type === "month")?.value)
  const months = Array.from({ length: 12 }, (_, i) => ({
    label: monthFormat.format(Date.UTC(year, month - 12 + i, 1)),
    amount: 0,
  }))
  let count = 0,
    total = 0
  let latest: string | null = null
  for (const subscription of member.subscriptions) {
    for (const payment of subscription.payments) {
      if (payment.status !== "paid") continue
      count++
      total += payment.amount
      const date = payment.paidAt ?? payment.createdAt
      if (!date) continue
      if (!latest || Date.parse(date) > Date.parse(latest)) latest = date
      const label = monthFormat.format(new Date(date))
      const bucket = months.find((m) => m.label === label)
      if (bucket) bucket.amount += payment.amount
    }
  }
  return { months, count, total, latest }
}

function getCurrentSubscription(subscriptions: MemberDetailSubscription[]) {
  return (
    subscriptions.find((subscription) => subscription.status === "active") ??
    subscriptions[0] ??
    null
  )
}

function canCancelPlan(subscription: MemberDetailSubscription | null) {
  return (
    subscription?.status === "active" ||
    subscription?.status === "pending_payment" ||
    subscription?.status === "pending_pt_setup"
  )
}

function MemberNotFound() {
  return (
    <PageShell
      parents={[{ label: "Members", href: "/members" }]}
      title="Member not found"
      description="This member record is not available from your workspace."
    >
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SearchX className="size-5 text-muted-foreground" />
            No matching member
          </CardTitle>
          <CardDescription>
            No accessible member record matched this request.
          </CardDescription>
        </CardHeader>
      </Card>
    </PageShell>
  )
}

export async function OwnerMemberDetailPage({
  memberId,
  showSessionsLink = false,
  canEdit = true,
  canDelete = true,
  canMessage = false,
}: OwnerMemberDetailPageProps) {
  let member = null
  let loadError: string | null = null

  try {
    member = await getMemberDetailData(memberId)
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Unable to load member"
  }

  const directoryLabel = showSessionsLink ? "My clients" : "Members"
  if (!member) {
    if (!loadError) return <MemberNotFound />
    return (
      <PageShell
        title={directoryLabel}
        parents={[{ label: directoryLabel, href: "/members" }]}
        breadcrumbTitle="Member unavailable"
      >
        <Alert variant="destructive">
          <AlertTitle>Member could not be loaded</AlertTitle>
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      </PageShell>
    )
  }
  const current = getCurrentSubscription(member.subscriptions)
  const { months, count, total, latest } = getSpending(member)
  const active = member.subscriptions.filter(
    (s) => s.status === "active"
  ).length
  const facts = [
    [
      "Member since",
      formatDate(
        member.createdAt ?? member.subscriptions.at(-1)?.createdAt ?? null
      ),
    ],
    ["Plan", current?.plan ?? "No subscription"],
    ["Facility", current?.facilityName ?? "None"],
    ["PT sessions", member.sessions.length],
    ["Profile updated", formatDate(member.updatedAt)],
  ] as const

  return (
    <PageShell
      title={member.name}
      parents={[{ label: directoryLabel, href: "/members" }]}
      breadcrumbTitle="Details"
    >
      <div className="flex flex-wrap justify-end gap-2">
        {member.phone && <CopyPhone phone={member.phone} />}
        {showSessionsLink && (
          <Button asChild variant="outline">
            <Link href={`/members/${member.id}/sessions`}>View sessions</Link>
          </Button>
        )}
        {canEdit && (
          <Button asChild>
            <Link href={`/members/${member.id}/edit`} scroll={false}>
              <Pencil />
              Edit member
            </Link>
          </Button>
        )}
        {canMessage && (
          <Button asChild>
            <Link href={`/messages?with=${encodeURIComponent(member.id)}`}>
              <MessagesSquare />
              Send message
            </Link>
          </Button>
        )}
      </div>
      <Card className="flex-row flex-wrap items-center justify-between gap-5 p-5 sm:p-6">
        <div className="flex min-w-0 flex-[1_1_420px] items-center gap-4">
          <Avatar className="size-14">
            {member.avatarUrl && <AvatarImage src={member.avatarUrl} alt="" />}
            <AvatarFallback
              className="text-base"
              style={{
                backgroundColor: `color-mix(in srgb,var(--chart-${(member.id.charCodeAt(0) % 5) + 1}) 30%,var(--card))`,
              }}
            >
              {getInitials(member.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1.5 wrap-anywhere">
            <h2 className="text-2xl leading-tight font-semibold tracking-tight">
              {member.name}
            </h2>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {member.phone ? (
                <a
                  href={"tel:" + member.phone.replace(/[^+0-9]/g, "")}
                  className="hover:underline"
                >
                  {member.phone}
                </a>
              ) : (
                "No phone number"
              )}
              <span>{current?.facilityName}</span>
            </div>
          </div>
        </div>
        <div className="grid gap-1 text-xs text-muted-foreground sm:text-right">
          Lifetime value
          <strong className="text-[2rem] leading-tight font-semibold tracking-tight text-foreground tabular-nums">
            {currencyFormatter.format(total)}
          </strong>
          Across {count} {count === 1 ? "payment" : "payments"}
        </div>
      </Card>
      <MetricStrip
        label="Membership figures"
        className="max-lg:[&>div:last-child]:col-span-2"
        items={[
          {
            label: "Subscriptions",
            value: member.subscriptions.length,
            description: active + " active",
          },
          {
            label: "Average payment",
            value: count ? currencyFormatter.format(total / count) : "—",
            description: "Paid memberships",
          },
          {
            label: "Last payment",
            value: latest ? formatDate(latest) : "—",
            description: count ? count + " paid to date" : "No payments yet",
          },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <MemberSpend months={months} />
        <Card className="px-5">
          <CardTitle>About</CardTitle>
          <dl className="divide-y text-[13px]">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium wrap-anywhere">
                  {value}
                </dd>
              </div>
            ))}
            {current && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                <dt>Status</dt>
                <dd>
                  <StatusBadge status={current.status} showDot>
                    {statusLabels[current.status]}
                  </StatusBadge>
                </dd>
              </div>
            )}
          </dl>
        </Card>
        <MemberHistory
          key={member.id + "-subscriptions"}
          title="Subscription history"
          empty="No subscriptions yet"
          rows={member.subscriptions.map((s) => ({
            id: s.id,
            title: s.plan,
            date: formatDate(s.createdAt),
            status: s.status,
            subscription: {
              price: currencyFormatter.format(s.finalPrice),
              label: statusLabels[s.status],
              details: [
                s.facilityName,
                s.hasPt
                  ? `${s.sessionCount ?? 0} PT sessions`
                  : `${s.durationDays ?? 0} access days`,
                `Expires ${formatDate(s.expiresAt)}`,
              ].join(" · "),
            },
          }))}
        />
        <MemberHistory
          key={member.id + "-sessions"}
          title="PT sessions"
          empty="No PT sessions yet"
          rows={member.sessions.map((session) => ({
            id: session.id,
            title: `#${session.sessionNumber ?? "–"} · ${session.trainerName}`,
            date: `${formatDateTime(session.startsAt)} – ${formatDateTime(session.endsAt)}`,
            status: getScheduleSessionStatus({
              starts_at: session.startsAt ?? "",
              status: session.status,
            }),
          }))}
        />
      </div>
      {canDelete && canCancelPlan(current) && (
        <Card className="flex-row flex-wrap items-center justify-between px-5">
          <CardTitle>Manage membership</CardTitle>
          <DeleteConfirmationButton
            action={cancelMemberPlan}
            confirmLabel="Cancel plan"
            description={`Cancel ${member.name}'s current plan? This keeps the member account and history, but cancels active or pending subscriptions, pending payments, and future scheduled PT sessions.`}
            inputName="memberId"
            inputValue={member.id}
            label="Cancel plan"
            successMessage="Plan cancelled"
            title="Cancel member plan?"
          />
        </Card>
      )}
    </PageShell>
  )
}
