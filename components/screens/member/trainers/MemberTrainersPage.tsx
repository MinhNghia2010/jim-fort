import Link from "next/link"
import { Building2, Dumbbell, UserRound } from "lucide-react"

import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { createClient } from "@/lib/supabase/server"

type FacilityPtRow = {
  facility_id: string
  pt_id: string
  created_at: string
  gym_facilities: { name: string | null } | null
  users: {
    full_name: string | null
    phone: string | null
    avatar_url: string | null
  } | null
}

export async function MemberTrainersPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("facility_pts")
    .select(
      "facility_id,pt_id,created_at,gym_facilities(name),users:pt_id(full_name,phone,avatar_url)"
    )
    .order("created_at", { ascending: true })

  const trainers = (data ?? []) as unknown as FacilityPtRow[]
  const trainersByFacility = new Map<string, FacilityPtRow[]>()

  for (const trainer of trainers) {
    const facilityTrainers = trainersByFacility.get(trainer.facility_id) ?? []
    facilityTrainers.push(trainer)
    trainersByFacility.set(trainer.facility_id, facilityTrainers)
  }

  return (
    <PageShell
      title="Trainers"
      description="Find personal trainers at the gyms where you’ve had a membership."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Trainers could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {trainers.length ? (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {Array.from(trainersByFacility.entries()).map(
            ([facilityId, facilityTrainers]) => (
              <Card key={facilityId} className="gap-0 py-0">
                <CardHeader>
                  <h2 className="flex items-center gap-2 py-4 font-heading text-lg font-semibold wrap-break-word">
                    <Building2
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    {facilityTrainers[0]?.gym_facilities?.name ??
                      "Gym facility"}
                  </h2>
                </CardHeader>
                <CardContent className="px-0">
                  <ul className="divide-y divide-border border-t">
                    {facilityTrainers.map((trainer) => {
                      const trainerName = trainer.users?.full_name ?? "Trainer"

                      return (
                        <li
                          key={trainer.pt_id}
                          className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
                        >
                          <Avatar size="lg">
                            {trainer.users?.avatar_url ? (
                              <AvatarImage
                                src={trainer.users.avatar_url}
                                alt=""
                              />
                            ) : null}
                            <AvatarFallback>
                              <UserRound
                                aria-hidden="true"
                                className="size-4"
                              />
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold wrap-break-word">
                              {trainerName}
                            </p>
                            {trainer.users?.phone ? (
                              <p className="text-xs wrap-break-word text-muted-foreground">
                                {trainer.users.phone}
                              </p>
                            ) : null}
                          </div>
                          <Button asChild variant="outline" size="sm">
                            <Link
                              href={`/trainers/${trainer.pt_id}`}
                              aria-label={`View trainer ${trainerName}`}
                            >
                              View trainer
                            </Link>
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                </CardContent>
              </Card>
            )
          )}
        </div>
      ) : !error ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dumbbell />
            </EmptyMedia>
            <EmptyTitle>No trainers available yet</EmptyTitle>
            <EmptyDescription>
              Trainers appear once your gym adds them to its roster.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
    </PageShell>
  )
}
