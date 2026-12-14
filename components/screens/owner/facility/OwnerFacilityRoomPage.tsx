import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, ChevronRight, CircleCheck } from "lucide-react"

import {
  getCreateEquipmentHref,
  getFacilityHref,
  getRoomEquipmentPageData,
  getRoomEquipmentHref,
  getRoomHref,
  getEquipmentHref,
} from "@/app/(main)/facility/data"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import { FacilityTrail } from "./FacilityDirectoryLink"
import { PageShell } from "@/components/PageShell"
import { EquipmentHealth, RoomActions, Facts } from "./FacilityViews"
import { StatusBadge } from "@/components/StatusBadge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardTitle } from "@/components/ui/card"

interface OwnerFacilityRoomPageProps {
  facilityId: string
  roomId: string
  canAddEquipment?: boolean
}

export async function OwnerFacilityRoomPage({
  facilityId,
  roomId,
  canAddEquipment = false,
}: OwnerFacilityRoomPageProps) {
  const data = await getRoomEquipmentPageData(facilityId, roomId)
  const facilityBackHref = getFacilityHref(data.facility?.slug ?? facilityId)

  if (!data.room && !data.errorMessage) {
    notFound()
  }

  if (!data.facility || !data.room) {
    return (
      <PageShell
        back={
          <FacilityTrail
            links={[
              {
                label: data.facility?.name ?? "Facility",
                href: facilityBackHref,
              },
            ]}
            current="Room not available"
          />
        }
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

  const { facility, room, statusCounts } = data
  const inventoryHref = getRoomEquipmentHref(facility.slug, room.slug)
  const cost = data.equipments.reduce((sum, item) => sum + item.cost, 0)
  const issues = data.equipments
    .filter((item) => item.status === "broken" || item.status === "maintenance")
    .sort(
      (a, b) => Number(b.status === "broken") - Number(a.status === "broken")
    )
  const preview = issues.length ? issues : data.equipments
  return (
    <PageShell
      back={
        <FacilityTrail
          current={room.name}
          links={[{ href: facilityBackHref, label: facility.name }]}
        />
      }
      title={room.name}
      actions={
        <RoomActions
          roomHref={getRoomHref(facility.slug, room.slug)}
          inventoryHref={inventoryHref}
          createHref={
            canAddEquipment
              ? getCreateEquipmentHref(facility.slug, room.slug)
              : undefined
          }
        />
      }
    >
      {data.errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Room data could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      ) : (
        <>
          <SummaryGrid label="Room equipment">
            <Metric
              title="Equipment"
              value={room.equipmentCount}
              caption="In this room"
              info="Equipment counts by status. Active, maintenance, broken and retired."
              href={inventoryHref}
              action="See inventory"
            >
              <Bars
                values={[
                  statusCounts.active,
                  statusCounts.maintenance,
                  statusCounts.broken,
                  statusCounts.retired,
                ]}
              />
            </Metric>
            <Metric
              title="Active"
              value={room.activeEquipmentCount}
              caption="In service"
              info="Share of this room’s equipment marked active."
              href="#equipment-health"
              action="See status"
            >
              <Ring
                percent={shareOf(
                  room.activeEquipmentCount,
                  room.equipmentCount
                )}
              />
            </Metric>
            <Metric
              title="Needs attention"
              value={issues.length}
              caption="Broken or in repair"
              info="Bars compare broken equipment and machines under maintenance."
              href="#equipment-preview"
              action={issues.length ? "See issues" : "See equipment"}
            >
              <Bars values={[statusCounts.broken, statusCounts.maintenance]} />
            </Metric>
            <Metric
              title="Purchase cost"
              value={cost.toLocaleString("en-US", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
              })}
              caption="Total invested"
              info="Recorded purchase costs for this room. Bars compare the ten highest costs."
              href={inventoryHref}
              action="Review costs"
            >
              <Bars
                thin
                values={data.equipments
                  .map((item) => item.cost)
                  .sort((a, b) => a - b)
                  .slice(-10)}
              />
            </Metric>
          </SummaryGrid>
          <div className="facility-panels grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <Card className="gap-0 py-0">
              <div
                id="equipment-preview"
                className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2 border-b p-5"
              >
                <CardTitle>
                  {issues.length
                    ? "Needs attention · " + issues.length
                    : "Equipment preview"}
                </CardTitle>
                <Link
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold underline decoration-foreground/20 underline-offset-4"
                  href={inventoryHref}
                >
                  All equipment <ArrowRight className="size-4" />
                </Link>
              </div>
              {!issues.length && room.equipmentCount > 0 && (
                <p className="flex items-center gap-2 px-5 pt-4 text-[13px] text-muted-foreground">
                  <CircleCheck className="size-4 text-success" />
                  No equipment marked broken or in maintenance.
                </p>
              )}
              {preview.length ? (
                <ul className="divide-y px-5">
                  {preview.slice(0, 8).map((item) => (
                    <li key={item.id}>
                      <Link
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-4 hover:text-primary sm:grid-cols-[minmax(0,1fr)_auto_auto]"
                        href={getEquipmentHref(
                          facility.slug,
                          room.slug,
                          item.slug
                        )}
                      >
                        <div className="min-w-0 wrap-anywhere">
                          <h3 className="font-semibold">{item.name}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.code} · {item.brand} {item.model}
                          </p>
                          {item.note && (
                            <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">
                              {item.note}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={item.status} showDot />
                        <ChevronRight
                          aria-hidden
                          className="col-start-2 row-start-1 size-4 text-muted-foreground sm:col-start-3"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-8 text-center text-muted-foreground">
                  No equipment in this room yet.
                </p>
              )}
              {preview.length > 8 && (
                <p className="border-t px-5 py-3 text-xs text-muted-foreground">
                  Showing 8 of {preview.length}
                </p>
              )}
            </Card>
            <div className="grid min-w-0 gap-4">
              <EquipmentHealth counts={statusCounts} />
              <Facts
                title="Room details"
                items={[
                  [
                    "Room status",
                    <StatusBadge key="status" status={room.status} showDot />,
                  ],

                  ["Last updated", room.updatedAtLabel],
                ]}
              >
                <p className="text-[13px] wrap-anywhere text-muted-foreground">
                  {room.description}
                </p>
              </Facts>
            </div>
          </div>
        </>
      )}
    </PageShell>
  )
}
