import Link from "next/link"
import { ArrowRight, Building2 } from "lucide-react"

import {
  getFacilityHref,
  getFacilityPageData,
} from "@/app/(main)/facility/data"
import { MetricStrip } from "@/components/MetricStrip"
import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export async function OwnerFacilityPage() {
  const data = await getFacilityPageData()

  return (
    <PageShell title="Facilities" description="Locations, rooms and equipment.">
      {data.errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Facility data could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <MetricStrip
        label="Facilities summary"
        items={[
          { label: "Locations", value: data.facilities.length },
          { label: "Rooms", value: data.totalRooms },
          {
            label: "Equipment",
            value: data.totalEquipment,
            description: `${data.activeEquipment} active`,
          },
          { label: "Active members", value: data.activeMembers },
        ]}
      />

      <section
        aria-labelledby="facility-directory"
        className="flex flex-col gap-4"
      >
        <h2 id="facility-directory" className="text-xl font-semibold">
          Location directory
        </h2>
        {data.facilities.length ? (
          <Card className="py-0">
            <CardContent>
              <ul className="divide-y">
                {data.facilities.map((facility) => (
                  <li
                    key={facility.id}
                    className="grid items-center gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]"
                  >
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold wrap-anywhere">
                        {facility.name}
                      </h3>
                      <p className="wrap-anywhere text-muted-foreground">
                        {facility.address}
                      </p>
                      <p className="wrap-anywhere text-muted-foreground">
                        {facility.phone}
                      </p>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Rooms", value: facility.roomCount },
                        { label: "Equipment", value: facility.equipmentCount },
                        {
                          label: "Active staff",
                          value: facility.activeStaffCount,
                        },
                        {
                          label: "Active members",
                          value: facility.activeMemberCount,
                        },
                      ].map(({ label, value }) => (
                        <div key={label}>
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd className="font-semibold tabular-nums">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <Button variant="outline" asChild className="w-fit">
                      <Link
                        href={getFacilityHref(facility.name)}
                        aria-label={`View ${facility.name}`}
                      >
                        View facility
                        <ArrowRight data-icon="inline-end" aria-hidden="true" />
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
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
      </section>
    </PageShell>
  )
}
