import Link from "next/link"
import {
  Sparkles,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
} from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import {
  Bars,
  Metric,
  Ring,
  SummaryGrid,
  Trend,
} from "@/components/screens/shared/DashboardSummary"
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
  ends_at: string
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

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "numeric",
  year: "numeric",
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

type MemberDashboard = {
  subscriptions: SubscriptionRow[]
  sessions: SessionRow[]
  payments: { amount: number | string; paid_at: string }[]
  feedback: { created_at: string; count: number }[]
}

async function loadMemberOverview() {
  const db = await createClient()
  const { data, error } = await db.rpc("member_dashboard_data")
  if (error?.code === "PGRST202" || error?.code === "42883")
    return loadLegacyOverview()
  const dashboard = data as MemberDashboard | null
  const failure =
    error ?? (dashboard ? null : { message: "Member dashboard unavailable" })
  return {
    subscriptionsResult: { data: dashboard?.subscriptions, error: failure },
    sessionsResult: { data: dashboard?.sessions, error: failure },
    paymentsResult: { data: dashboard?.payments, error: failure },
    feedbackResult: { data: dashboard?.feedback, error: failure },
  }
}

async function loadLegacyOverview() {
  const supabase = await createClient()
  const [subscriptionsResult, sessionsResult, paymentsResult, feedbackResult] =
    await Promise.all([
      supabase
        .from("membership_subscriptions")
        .select("id,status,final_price,membership_packages(name)")
        .order("created_at", { ascending: false }),
      supabase
        .from("membership_pt_sessions")
        .select("id,starts_at,ends_at,status,users:pt_id(full_name)")
        .in("status", ["scheduled", "rescheduled", "missed"])
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(3),
      fetchAllPages(
        supabase
          .from("membership_payments")
          .select("amount,paid_at,created_at")
          .eq("status", "paid")
          .order("id", { ascending: true })
      ),
      fetchAllPages(
        supabase.from("facility_feedbacks").select("created_at").order("id")
      ),
    ])

  return {
    subscriptionsResult,
    sessionsResult,
    paymentsResult: {
      ...paymentsResult,
      data: paymentsResult.data.map((row) => ({
        amount: row.amount,
        paid_at: row.paid_at ?? row.created_at,
      })),
    },
    feedbackResult: {
      ...feedbackResult,
      data: feedbackResult.data.map((row) => ({
        created_at: row.created_at,
        count: 1,
      })),
    },
  }
}

export async function MemberOverviewPage() {
  const {
    subscriptionsResult,
    sessionsResult,
    paymentsResult,
    feedbackResult,
  } = await loadMemberOverview()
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
  const planShare = subscriptions.length
    ? Math.round((activeSubscriptions.length * 100) / subscriptions.length)
    : 0
  const durations = upcomingSessions.map(
    (session) =>
      (Date.parse(session.ends_at) - Date.parse(session.starts_at)) / 60000
  )
  const [m, y] = monthFormatter.format(new Date()).split("/").map(Number)
  const months = Array.from({ length: 7 }, (_, i) =>
    monthFormatter.format(new Date(Date.UTC(y, m - 7 + i, 1)))
  )
  const paymentTotals = months.map(() => 0)
  const feedbackCounts = months.map(() => 0)
  for (const payment of paymentsResult.data ?? []) {
    const index = months.indexOf(
      monthFormatter.format(new Date(payment.paid_at))
    )
    if (index >= 0) paymentTotals[index] += Number(payment.amount)
  }
  for (const feedback of feedbackResult.data ?? []) {
    const index = months.indexOf(
      monthFormatter.format(new Date(feedback.created_at))
    )
    if (index >= 0) feedbackCounts[index] += feedback.count
  }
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

      <SummaryGrid label="Member summary">
        <Metric
          title="Next session"
          value={
            nextSessionDate ? shortDateFormatter.format(nextSessionDate) : "—"
          }
          caption={
            nextSessionDate
              ? `${timeFormatter.format(nextSessionDate)} · ${nextSession?.users?.full_name ?? "Personal trainer"}`
              : "Nothing booked yet"
          }
          info="Bars compare the length of your next three training sessions, soonest first."
          href={
            nextSession ? `/schedule/sessions/${nextSession.id}` : "/schedule"
          }
          action={nextSession ? "See session" : "See schedule"}
        >
          <Bars values={durations} />
        </Metric>
        <Metric
          title="Active plans"
          value={activeSubscriptions.length}
          caption={
            pendingSubscriptions.length
              ? `${pendingSubscriptions.length} waiting on you`
              : "Nothing pending"
          }
          info={`${planShare}% of all your subscriptions are currently active.`}
          href="/subscriptions"
          action="See plans"
        >
          <Ring percent={planShare} />
        </Metric>
        <Metric
          title="Total paid"
          value={
            paymentsResult.error
              ? "—"
              : currencyFormatter.format(Number(paidTotal) || 0)
          }
          caption="All payments"
          info="Total paid for memberships. The line shows monthly payments over the last seven months."
          href="/payments"
          action="See payments"
        >
          {!paymentsResult.error && <Trend values={paymentTotals} />}
        </Metric>
        <Metric
          title="Feedback sent"
          value={
            feedbackResult.error
              ? "—"
              : (feedbackResult.data?.reduce(
                  (sum, row) => sum + row.count,
                  0
                ) ?? 0)
          }
          caption="To your facilities"
          info="Feedback sent to your gyms. Bars show monthly counts over the last seven months."
          href="/feedback"
          action="See feedback"
        >
          {!feedbackResult.error && <Bars thin values={feedbackCounts} />}
        </Metric>
      </SummaryGrid>

      <div className="workspace-sections grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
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
