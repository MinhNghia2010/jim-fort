import Link from "next/link"
import { notFound } from "next/navigation"
import { Plus } from "lucide-react"

import {
  getCreateRoomHref,
  getFacilityDetailPageData,
  getRoomHref,
} from "@/app/(main)/facility/data"
import { FacilityTrail } from "./FacilityDirectoryLink"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import { PageShell } from "@/components/PageShell"
import { EquipmentHealth, Facts } from "./FacilityViews"
import { RoomDirectory } from "./RoomDirectory"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

interface OwnerFacilityDetailPageProps {
  facilityId: string
  canAddRoom?: boolean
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

  const activeRooms = facility.rooms.filter(
    (room) => room.status === "active"
  ).length
  return (
    <PageShell
      title={facility.name}
      description={facility.description}
      back={<FacilityTrail current={facility.name} />}
      actions={
        canAddRoom ? (
          <Button asChild>
            <Link href={getCreateRoomHref(facility.slug)} scroll={false}>
              <Plus data-icon="inline-start" />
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

      <SummaryGrid label="Facility summary">
        <Metric
          title="Rooms"
          value={facility.roomCount}
          caption={activeRooms + " active"}
          info="Rooms by status, from left to right. Active, under maintenance and closed."
          href="#rooms"
          action="See rooms"
        >
          <Bars
            values={["active", "maintenance", "closed"].map(
              (status) =>
                facility.rooms.filter((room) => room.status === status).length
            )}
          />
        </Metric>
        <Metric
          title="Equipment"
          value={facility.equipmentCount}
          caption={facility.activeEquipmentCount + " active"}
          info="Share of equipment marked active at this facility."
          href="#equipment-health"
          action="See status"
        >
          <Ring
            percent={shareOf(
              facility.activeEquipmentCount,
              facility.equipmentCount
            )}
          />
        </Metric>
        <Metric
          title="Active staff"
          value={facility.activeStaffCount}
          caption={`Of ${facility.totalStaff} staff`}
          info="Share of this location’s staff records marked active."
          href="/staffs"
          action="Staff directory"
        >
          <Ring
            percent={shareOf(facility.activeStaffCount, facility.totalStaff)}
          />
        </Metric>
        <Metric
          title="Active members"
          value={facility.activeMemberCount}
          caption={`Of ${facility.totalMembers} members`}
          info="Share of members at this location with at least one active subscription."
          href="/members"
          action="Member directory"
        >
          <Ring
            percent={shareOf(facility.activeMemberCount, facility.totalMembers)}
          />
        </Metric>
      </SummaryGrid>
      <div className="facility-panels grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <RoomDirectory
          rooms={facility.rooms.map((room) => ({
            ...room,
            href: getRoomHref(facility.slug, room.slug),
          }))}
        />
        <div className="grid min-w-0 gap-4">
          <EquipmentHealth counts={facility.statusCounts} />
          <Facts
            title="Location details"
            items={[
              ["Name", facility.name],
              ["Address", facility.address],
              ["Phone", facility.phone],
              ["Created", facility.createdAtLabel],
              ["Last updated", facility.updatedAtLabel],
            ]}
          >
            <p className="text-[13px] wrap-anywhere text-muted-foreground">
              {facility.description}
            </p>
          </Facts>
        </div>
      </div>
    </PageShell>
  )
}
