import Link from "next/link"
import { notFound } from "next/navigation"
import { MessagesSquare, Phone, UserRound } from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { getScheduleSessionStatus } from "@/lib/features/shared/schedule/utils"
import { createClient } from "@/lib/supabase/server"

type TrainerRow = {
  facility_id: string
  pt_id: string
  gym_facilities: { name: string | null } | null
  users: {
    full_name: string | null
    phone: string | null
    avatar_url: string | null
  } | null
}

type SessionRow = {
  id: string
  session_number: number
  starts_at: string
  ends_at: string
  status: string
}

type AssignmentRow = {
  id: string
  status: string
  schedule_starts_on: string | null
  schedule_note: string | null
}

interface MemberTrainerDetailPageProps {
  trainerId: string
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
})

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
})

export async function MemberTrainerDetailPage({
  trainerId,
}: MemberTrainerDetailPageProps) {
  const supabase = await createClient()
  const [trainerResult, sessionsResult, assignmentsResult] = await Promise.all([
    supabase
      .from("facility_pts")
      .select(
        "facility_id,pt_id,gym_facilities(name),users:pt_id(full_name,phone,avatar_url)"
      )
      .eq("pt_id", trainerId)
      .maybeSingle(),
    supabase
      .from("membership_pt_sessions")
      .select("id,session_number,starts_at,ends_at,status")
      .eq("pt_id", trainerId)
      .order("starts_at", { ascending: true })
      .limit(8),
    supabase
      .from("membership_pt_assignments")
      .select("id,status,schedule_starts_on,schedule_note")
      .eq("pt_id", trainerId)
      .order("assigned_at", { ascending: false })
      .limit(5),
  ])

  if (!trainerResult.data && !trainerResult.error) {
    notFound()
  }

  const trainer = trainerResult.data as unknown as TrainerRow | null
  const sessions = (sessionsResult.data ?? []) as SessionRow[]
  const assignments = (assignmentsResult.data ?? []) as AssignmentRow[]
  const error =
    trainerResult.error ?? sessionsResult.error ?? assignmentsResult.error
  const isAssignedTrainer = assignments.some(
    (assignment) => assignment.status === "accepted"
  )

  return (
    <PageShell
      parents={[{ label: "Trainers", href: "/trainers" }]}
      title={trainer?.users?.full_name ?? "Trainer"}
      description={trainer?.gym_facilities?.name ?? "Personal trainer"}
      actions={
        isAssignedTrainer ? (
          <Button asChild>
            <Link href={`/messages?with=${encodeURIComponent(trainerId)}`}>
              <MessagesSquare data-icon="inline-start" />
              Message trainer
            </Link>
          </Button>
        ) : undefined
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Trainer could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {trainer ? (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader>
                <h2 className="font-heading text-lg font-semibold">Sessions</h2>
              </CardHeader>
              <CardContent>
                {sessions.length ? (
                  <ul className="divide-y divide-border">
                    {sessions.map((session) => {
                      const startsAt = new Date(session.starts_at)
                      const endsAt = new Date(session.ends_at)

                      return (
                        <li
                          key={session.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <Link
                              href={`/schedule/sessions/${session.id}`}
                              className="font-semibold hover:underline"
                            >
                              Session {session.session_number}
                            </Link>
                            <p className="text-sm text-muted-foreground">
                              <time dateTime={session.starts_at}>
                                {dateFormatter.format(startsAt)},{" "}
                                {timeFormatter.format(startsAt)}
                              </time>
                              {"–"}
                              <time dateTime={session.ends_at}>
                                {timeFormatter.format(endsAt)}
                              </time>
                            </p>
                          </div>
                          <StatusBadge
                            status={getScheduleSessionStatus(session)}
                            showDot
                          />
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No sessions with this trainer yet.
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="grid min-w-0 gap-4">
              <Card>
                <CardHeader className="flex items-center gap-3">
                  <Avatar size="lg">
                    {trainer.users?.avatar_url ? (
                      <AvatarImage src={trainer.users.avatar_url} alt="" />
                    ) : null}
                    <AvatarFallback>
                      <UserRound aria-hidden="true" className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-semibold">
                      Trainer information
                    </h2>
                    {trainer.users?.phone ? (
                      <CardDescription className="flex items-center gap-1.5 wrap-break-word">
                        <Phone
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        {trainer.users.phone}
                      </CardDescription>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent>
                  <Button asChild>
                    <Link href="/memberships">Choose a training plan</Link>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <h2 className="font-heading text-lg font-semibold">
                    Assignments
                  </h2>
                </CardHeader>
                <CardContent>
                  {assignments.length ? (
                    <ul className="divide-y divide-border">
                      {assignments.map((assignment) => (
                        <li
                          key={assignment.id}
                          className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <StatusBadge status={assignment.status} showDot />
                            <span className="text-muted-foreground">
                              {assignment.schedule_starts_on
                                ? dateFormatter.format(
                                    new Date(assignment.schedule_starts_on)
                                  )
                                : "No start date"}
                            </span>
                          </div>
                          {assignment.schedule_note ? (
                            <p className="text-sm wrap-break-word whitespace-pre-wrap text-muted-foreground">
                              {assignment.schedule_note}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No assignments with this trainer yet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      ) : null}
    </PageShell>
  )
}
