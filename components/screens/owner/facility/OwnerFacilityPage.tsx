import Link from "next/link"
import { ArrowUpRight, Building2, MapPin, Phone } from "lucide-react"

import {
  getFacilityHref,
  getFacilityPageData,
} from "@/app/(main)/facility/data"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export async function OwnerFacilityPage() {
  const data = await getFacilityPageData()

  const staffed = data.facilities.filter((f) => f.activeStaffCount > 0).length
  const mostRooms = [...data.facilities].sort(
    (a, b) => b.roomCount - a.roomCount
  )[0]
  const mostEquipment = [...data.facilities].sort(
    (a, b) => b.equipmentCount - a.equipmentCount
  )[0]

  return (
    <PageShell
      title="Facilities"
      description="Find a gym location and review its rooms, equipment, staff, and members."
    >
      {data.errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Facility data could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <SummaryGrid label="Facilities summary">
        <Metric
          title="Locations"
          value={data.facilities.length}
          caption={staffed + " staffed"}
          info="Share of locations with at least one active staff record."
          href="#locations"
          action="See locations"
        >
          <Ring percent={shareOf(staffed, data.facilities.length)} />
        </Metric>
        <Metric
          title="Rooms"
          value={data.totalRooms}
          caption="Across locations"
          info="Room counts for up to ten locations, in directory order."
          href={
            mostRooms
              ? getFacilityHref(mostRooms.slug) + "#rooms"
              : "#locations"
          }
          action={mostRooms ? "Most rooms" : "See locations"}
        >
          <Bars
            values={data.facilities.slice(0, 10).map((f) => f.roomCount)}
            thin={data.facilities.length > 4}
          />
        </Metric>
        <Metric
          title="Equipment"
          value={data.totalEquipment}
          caption={data.activeEquipment + " active"}
          info="Share of equipment marked active across all locations."
          href={
            mostEquipment
              ? getFacilityHref(mostEquipment.slug) + "#equipment-health"
              : "#locations"
          }
          action={mostEquipment ? "Most equipment" : "See locations"}
        >
          <Ring percent={shareOf(data.activeEquipment, data.totalEquipment)} />
        </Metric>
        <Metric
          title="Active members"
          value={data.activeMembers}
          caption="Across locations"
          info="Unique members with active subscriptions. Bars show membership counts by location in directory order, up to ten."
          href="/members"
          action="See members"
        >
          <Bars
            thin={data.facilities.length > 4}
            values={data.facilities
              .slice(0, 10)
              .map((f) => f.activeMemberCount)}
          />
        </Metric>
      </SummaryGrid>

      <div id="locations" className="scroll-mt-24">
        {data.facilities.length ? (
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {data.facilities.map((facility) => (
              <Card
                key={facility.id}
                className="py-0 transition-shadow hover:shadow-lift"
              >
                <Link
                  href={getFacilityHref(facility.slug)}
                  aria-label={"View " + facility.name}
                  className="flex h-full flex-col gap-5 p-5 focus-visible:outline-offset-[-3px]"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-chart-2/25">
                      <Building2 className="size-5" />
                    </span>
                    <h2 className="grow text-lg font-semibold wrap-anywhere">
                      {facility.name}
                    </h2>
                    <ArrowUpRight className="size-5 shrink-0" />
                  </div>
                  <div className="grid gap-2 text-[13px] wrap-anywhere text-muted-foreground">
                    <p className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0" />
                      {facility.address}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0" />
                      {facility.phone}
                    </p>
                  </div>
                  <dl className="mt-auto grid grid-cols-2 gap-4 border-t pt-4">
                    {Object.entries({
                      Rooms: facility.roomCount,
                      Equipment: facility.equipmentCount,
                      "Active staff": facility.activeStaffCount,
                      "Active members": facility.activeMemberCount,
                    }).map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-xs text-muted-foreground">
                          {label}
                        </dt>
                        <dd className="text-xl font-semibold tabular-nums">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Link>
              </Card>
            ))}
          </div>
        ) : (
          <Empty className="border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Building2 aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>No facilities found</EmptyTitle>
              <EmptyDescription>
                Locations available to your account will appear here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </PageShell>
  )
}
