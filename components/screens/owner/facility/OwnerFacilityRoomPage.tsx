import Link from "next/link"
import { notFound } from "next/navigation"
import { CirclePlus } from "lucide-react"

import {
  getCreateEquipmentHref,
  getFacilityHref,
  getRoomEquipmentPageData,
  getRoomEquipmentHref,
  type RoomStatus,
} from "@/app/(main)/facility/data"
import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import { OwnerRoomEquipmentTable } from "@/components/screens/owner/facility/OwnerRoomEquipmentTable"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface OwnerFacilityRoomPageProps {
  facilityName: string
  roomId: string
  canAddEquipment?: boolean
}

const roomStatusLabels: Record<RoomStatus, string> = {
  active: "Active",
  maintenance: "Maintenance",
  closed: "Closed",
}

export async function OwnerFacilityRoomPage({
  facilityName,
  roomId,
  canAddEquipment = false,
}: OwnerFacilityRoomPageProps) {
  const data = await getRoomEquipmentPageData(facilityName, roomId)
  const facilityBackHref = getFacilityHref(data.facility?.name ?? facilityName)

  if (!data.room && !data.errorMessage) {
    notFound()
  }

  if (!data.facility || !data.room) {
    return (
      <PageShell
        backHref={facilityBackHref}
        eyebrow="Facility room"
        title="Room not available"
        description="The requested room could not be loaded."
      >
        <Alert variant="destructive">
          <AlertTitle>Room data could not be loaded</AlertTitle>
          <AlertDescription>
            {data.errorMessage ?? "The requested room was not found."}
          </AlertDescription>
        </Alert>
      </PageShell>
    )
  }

  const { facility, room } = data
  const statusCounts = {
    active: data.equipments.filter((equipment) => equipment.status === "active")
      .length,
    maintenance: data.equipments.filter(
      (equipment) => equipment.status === "maintenance"
    ).length,
    broken: data.equipments.filter((equipment) => equipment.status === "broken")
      .length,
    retired: data.equipments.filter(
      (equipment) => equipment.status === "retired"
    ).length,
  }

  return (
    <PageShell
      backHref={facilityBackHref}
      backLabel="Back to facility"
      eyebrow={facility.name}
      title={room.name}
      description={room.description}
      actions={
        <>
          <Button variant="outline" asChild>
            <Link href={getRoomEquipmentHref(facility.name, room.id)}>
              View equipment
            </Link>
          </Button>
          {canAddEquipment ? (
            <Button asChild>
              <Link href={getCreateEquipmentHref(facility.name, room.id)}>
                <CirclePlus data-icon="inline-start" />
                Add equipment
              </Link>
            </Button>
          ) : null}
        </>
      }
    >
      {data.errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Room data could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Room status</dt>
          <dd>
            <StatusBadge status={room.status} showDot>
              {roomStatusLabels[room.status]}
            </StatusBadge>
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Last updated</dt>
          <dd>{room.updatedAtLabel}</dd>
        </div>
      </dl>

      <MetricStrip
        label="Equipment status"
        items={[
          { label: "Active", value: statusCounts.active },
          { label: "Maintenance", value: statusCounts.maintenance },
          { label: "Broken", value: statusCounts.broken },
          { label: "Retired", value: statusCounts.retired },
        ]}
      />

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b py-4">
          <CardTitle>Equipment in this room</CardTitle>
          <CardDescription>
            {room.equipmentCount} total, {room.issueEquipmentCount} need attention
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <OwnerRoomEquipmentTable
            equipments={data.equipments}
            facilityName={facility.name}
            roomId={room.id}
            canAddEquipment={canAddEquipment}
          />
        </CardContent>
      </Card>
    </PageShell>
  )
}
