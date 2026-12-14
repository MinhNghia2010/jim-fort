import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, CirclePlus, MapPin } from "lucide-react"

import {
  getCreateRoomHref,
  getFacilityDetailPageData,
  getRoomHref,
  type RoomStatus,
} from "@/app/(main)/facility/data"
import { FacilityDirectoryLink } from "./FacilityDirectoryLink"
import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

interface OwnerFacilityDetailPageProps {
  facilityId: string
  canAddRoom?: boolean
}

const roomStatusLabels: Record<RoomStatus, string> = {
  active: "Active",
  maintenance: "Maintenance",
  closed: "Closed",
}

export async function OwnerFacilityDetailPage({
  facilityId,
  canAddRoom = false,
}: OwnerFacilityDetailPageProps) {
  const data = await getFacilityDetailPageData(facilityId)

  if (!data.facility && !data.errorMessage) {
    notFound()
  }

  const facility = data.facility

  if (!facility) {
    return (
      <PageShell
        eyebrow="Facility"
        title="Facility not available"
        description="The requested facility could not be loaded."
      >
        <Alert variant="destructive">
          <AlertTitle>Facility data could not be loaded</AlertTitle>
          <AlertDescription>
            {data.errorMessage ?? "The requested facility was not found."}
          </AlertDescription>
        </Alert>
      </PageShell>
    )
  }

  return (
    <PageShell
      eyebrow="Facility"
      title={facility.name}
      description={facility.description}
      back={<FacilityDirectoryLink />}
      actions={
        canAddRoom ? (
          <Button asChild>
            <Link href={getCreateRoomHref(facility.id)}>
              <CirclePlus data-icon="inline-start" />
              Add room
            </Link>
          </Button>
        ) : undefined
      }
    >
      {data.errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Facility data could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <MetricStrip label="Facility summary" items={[{ label: "Rooms", value: facility.roomCount, description: "Configured facility rooms" },
{ label: "Equipment", value: facility.equipmentCount, description: `${facility.activeEquipmentCount} active equipment records` },
{ label: "Active staff", value: facility.activeStaffCount, description: "Staff currently active" },
{ label: "Members", value: facility.activeMemberCount, description: "Active membership subscriptions" }]} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b py-4">
            <h2 className="text-lg font-semibold">Rooms</h2>
          </CardHeader>
          <CardContent>
            {facility.rooms.length ? (
              <ul className="divide-y">
                {facility.rooms.map((room) => (
                  <li key={room.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                    <div className="min-w-0 flex-1 basis-48">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold wrap-anywhere">{room.name}</h3>
                        <StatusBadge status={room.status} showDot>
                          {roomStatusLabels[room.status]}
                        </StatusBadge>
                      </div>
                      <p className="wrap-anywhere text-muted-foreground">{room.description}</p>
                      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                        <div className="flex gap-1">
                          <dt className="text-muted-foreground">Equipment</dt>
                          <dd className="font-semibold tabular-nums">{room.equipmentCount}</dd>
                        </div>
                        <div className="flex gap-1">
                          <dt className="text-muted-foreground">Issues</dt>
                          <dd className="font-semibold tabular-nums">{room.issueEquipmentCount}</dd>
                        </div>
                      </dl>
                      <p className="mt-1 text-xs text-muted-foreground">Updated {room.updatedAtLabel}</p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link
                        href={getRoomHref(facility.id, room.id)}
                        aria-label={`View ${room.name}`}
                      >
                        View room
                        <ArrowRight data-icon="inline-end" aria-hidden="true" />
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty className="min-h-64">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <MapPin />
                  </EmptyMedia>
                  <EmptyTitle>No rooms found</EmptyTitle>
                  <EmptyDescription>
                    Rooms for this facility will appear here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
        <Card className="gap-0">
          <CardHeader>
            <CardTitle>Location details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              {[
                { label: "Address", value: facility.address },
                { label: "Phone", value: facility.phone },
                { label: "Created", value: facility.createdAtLabel },
                { label: "Last updated", value: facility.updatedAtLabel },
              ].map(({ label, value }) => (
                <div key={label} className="grid gap-1 py-2.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
