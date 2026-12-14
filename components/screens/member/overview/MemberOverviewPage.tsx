import Link from "next/link"
import {
  Sparkles,
  ArrowUpRight,
  BadgePercent,
  CalendarDays,
  ChevronRight,
  CreditCard,
  MessageCircle,
} from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { SummaryCard } from "@/components/SummaryCard"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  isUpcomingScheduleSession,
  scheduleTimeZone,
} from "@/lib/features/shared/schedule/utils"
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages"
import { createClient } from "@/lib/supabase/server"

type SubscriptionRow = {
  id: string
  status: string
  final_price: number | string
  membership_packages: { name: string | null } | null
}

type SessionRow = {
  id: string
  starts_at: string
  status: string
  users: { full_name: string | null } | null
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: scheduleTimeZone,
})

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: scheduleTimeZone,
})

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  timeStyle: "short",
  timeZone: scheduleTimeZone,
})

function getPlanName(subscription: SubscriptionRow) {
  return subscription.membership_packages?.name ?? "Membership"
}

function MembershipAction({ subscription }: { subscription: SubscriptionRow }) {
  const name = getPlanName(subscription)
  const isActive = subscription.status === "active"
  const label =
    subscription.status === "pending_payment"
      ? "Continue to payment"
      : subscription.status === "pending_pt_setup"
        ? "Review PT setup"
        : "View membership"

  return (
    <Button
      asChild
      variant={isActive ? "outline" : "default"}
      className="w-fit"
    >
      <Link
        href={`/subscriptions/${subscription.id}`}
        aria-label={`${label} for ${name}`}
      >
        {label}
      </Link>
    </Button>
  )
}

function TrainingSession({
  session,
  first,
}: {
  session: SessionRow
  first: boolean
}) {
  const startsAt = new Date(session.starts_at)
  const day = dateFormatter.format(startsAt)
  const time = timeFormatter.format(startsAt)
  const trainer = session.users?.full_name ?? "Personal trainer"
  const href = `/schedule/sessions/${session.id}`

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3 first:pt-0 last:pb-0">
      {first ? (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>
      ) : null}
      <div className="flex min-w-0 flex-1 basis-36 flex-col gap-0.5">
        {first ? (
          <span className="text-xs font-semibold text-muted-foreground">
            Next session
          </span>
        ) : null}
        <time
          dateTime={session.starts_at}
          className={
            first
              ? "text-lg leading-tight font-semibold tracking-tight sm:text-xl"
              : "text-sm font-semibold"
          }
        >
          {day} at {time}
        </time>
        <span className="text-sm wrap-break-word text-muted-foreground">
          {trainer}
        </span>
      </div>
      <Button
        asChild
        variant={first ? "default" : "secondary"}
        size="sm"
        className="ml-auto"
      >
        <Link
          href={href}
          aria-label={`View session with ${trainer} on ${day} at ${time}`}
        >
          View session
        </Link>
      </Button>
    </li>
  )
}

export async function MemberOverviewPage() {
  const supabase = await createClient()
  const [subscriptionsResult, sessionsResult, paymentsResult, feedbackResult] =
    await Promise.all([
      supabase
        .from("membership_subscriptions")
        .select("id,status,final_price,membership_packages(name)")
        .order("created_at", { ascending: false }),
      supabase
        .from("membership_pt_sessions")
        .select("id,starts_at,status,users:pt_id(full_name)")
        .in("status", ["scheduled", "rescheduled", "missed"])
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(3),
      fetchAllPages(
        supabase
          .from("membership_payments")
          .select("amount")
          .eq("status", "paid")
          .order("id", { ascending: true })
      ),
      supabase.from("facility_feedbacks").select("id").limit(100),
    ])

  const subscriptions = (subscriptionsResult.data ??
    []) as unknown as SubscriptionRow[]
  const sessions = (sessionsResult.data ?? []) as unknown as SessionRow[]
  const upcomingSessions = sessions.filter((session) =>
    isUpcomingScheduleSession(session)
  )
  const paidTotal = (paymentsResult.data ?? []).reduce(
    (sum, payment) => sum + Number(payment.amount ?? 0),
    0
  )
  const activeSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === "active"
  )
  const pendingSubscriptions = subscriptions.filter((subscription) =>
    ["pending_pt_setup", "pending_payment"].includes(subscription.status)
  )
  const highlightedSubscriptions = [
    activeSubscriptions.at(0),
    pendingSubscriptions.at(0),
  ].filter((subscription) => subscription !== undefined)
  const recentSubscriptions = subscriptions
    .slice(0, 4)
    .filter(
      (subscription) =>
        !highlightedSubscriptions.some(
          (highlighted) => highlighted.id === subscription.id
        )
    )
  const error =
    subscriptionsResult.error ??
    sessionsResult.error ??
    paymentsResult.error ??
    feedbackResult.error
  const nextSession = upcomingSessions.at(0)
  const nextSessionDate = nextSession ? new Date(nextSession.starts_at) : null

  return (
    <PageShell
      title="Overview"
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href="/workouts">
              <Sparkles data-icon="inline-start" />
              AI Workouts
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/memberships">Browse plans</Link>
          </Button>
          <Button asChild>
            <Link href="/schedule">
              Open schedule
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </Button>
        </>
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Overview data could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="tile-stagger grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <SummaryCard
          variant="emphasis"
          title="Next session"
          icon={CalendarDays}
          value={
            nextSessionDate ? shortDateFormatter.format(nextSessionDate) : "—"
          }
          description={
            nextSessionDate
              ? `${timeFormatter.format(nextSessionDate)} · ${nextSession?.users?.full_name ?? "Personal trainer"}`
              : "Nothing booked yet"
          }
        />
        <SummaryCard
          title="Active plans"
          icon={BadgePercent}
          value={activeSubscriptions.length}
          description={
            pendingSubscriptions.length
              ? `${pendingSubscriptions.length} waiting on you`
              : "Nothing pending"
          }
        />
        <SummaryCard
          variant="muted"
          title="Total paid"
          icon={CreditCard}
          value={
            paymentsResult.error
              ? "—"
              : currencyFormatter.format(Number(paidTotal) || 0)
          }
          description="All payments"
        />
        <SummaryCard
          variant="muted"
          title="Feedback sent"
          icon={MessageCircle}
          value={
            feedbackResult.error ? "—" : (feedbackResult.data?.length ?? 0)
          }
          description="To your facilities"
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="member-overview-training">
          <Card className="gap-3">
            <CardHeader className="flex flex-wrap items-center justify-between gap-x-4">
              <h2
                id="member-overview-training"
                className="text-[15px] font-semibold"
              >
                Upcoming training
              </h2>
              <Button asChild variant="secondary" size="sm">
                <Link href="/schedule">All sessions</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {upcomingSessions.length ? (
                <ul className="divide-y divide-border">
                  {upcomingSessions.map((session, index) => (
                    <TrainingSession
                      key={session.id}
                      session={session}
                      first={index === 0}
                    />
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">
                  {sessionsResult.error
                    ? "Upcoming sessions are unavailable."
                    : "No upcoming training sessions."}
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        <section aria-labelledby="member-overview-membership">
          <Card className="gap-3">
            <CardHeader className="flex flex-wrap items-center justify-between gap-x-4">
              <h2
                id="member-overview-membership"
                className="text-[15px] font-semibold"
              >
                Membership
              </h2>
              <Button asChild variant="secondary" size="sm">
                <Link href="/subscriptions">All plans</Link>
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {activeSubscriptions.length > 1 ||
              pendingSubscriptions.length > 1 ? (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                  {activeSubscriptions.length > 1 ? (
                    <p>{`${activeSubscriptions.length} active memberships`}</p>
                  ) : null}
                  {pendingSubscriptions.length > 1 ? (
                    <p>{`${pendingSubscriptions.length} pending memberships`}</p>
                  ) : null}
                </div>
              ) : null}
              {highlightedSubscriptions.length ? (
                <ul
                  aria-label="Current and pending memberships"
                  className="divide-y divide-border"
                >
                  {highlightedSubscriptions.map((subscription) => (
                    <li
                      key={subscription.id}
                      className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <p className="min-w-0 text-lg leading-tight font-semibold wrap-break-word">
                          {getPlanName(subscription)}
                        </p>
                        <StatusBadge status={subscription.status} showDot />
                      </div>
                      <MembershipAction subscription={subscription} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-muted-foreground">
                    {subscriptionsResult.error
                      ? "Your memberships are unavailable."
                      : "No active membership."}
                  </p>
                  <Button asChild className="w-fit">
                    <Link href="/memberships">Browse plans</Link>
                  </Button>
                </div>
              )}

              {recentSubscriptions.length ? (
                <ul
                  aria-label="Recent subscriptions"
                  className="divide-y divide-border border-t"
                >
                  {recentSubscriptions.map((subscription) => (
                    <li key={subscription.id}>
                      <Link
                        href={`/subscriptions/${subscription.id}`}
                        className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 rounded-sm py-1.5 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className="min-w-0 flex-1 font-medium wrap-break-word">
                          {getPlanName(subscription)}
                        </span>
                        <StatusBadge status={subscription.status} showDot />
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 shrink-0 text-muted-foreground"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        </section>
      </div>
    </PageShell>
  )
}
