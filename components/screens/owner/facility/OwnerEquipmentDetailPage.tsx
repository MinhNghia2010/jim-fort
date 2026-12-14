import { FormPanel } from "@/components/EditorPanel"
import { notFound } from "next/navigation"
import { Facts } from "./FacilityViews"

import { reportEquipmentIssue } from "@/app/(main)/manager-actions"
import {
  getEquipmentDetailPageData,
  getRoomEquipmentHref,
  getFacilityHref,
  getRoomHref,
} from "@/app/(main)/facility/data"
import { FormSelect } from "@/components/FormSelect"
import { FacilityTrail } from "./FacilityDirectoryLink"
import { PageShell } from "@/components/PageShell"
import { StatusBadge } from "@/components/StatusBadge"
import { ManagerActionForm } from "@/components/screens/manager/ManagerActionForm"
import { OwnerEquipmentIssueReportsCard } from "@/components/screens/owner/facility/OwnerEquipmentIssueReportsCard"
import type { RoomEquipmentStatus } from "@/components/screens/owner/facility/OwnerRoomEquipmentTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface OwnerEquipmentDetailPageProps {
  facilityId: string
  roomId: string
  equipmentId: string
  canManageEquipment?: boolean
}

const statusLabels: Record<RoomEquipmentStatus, string> = {
  active: "Active",
  maintenance: "Maintenance",
  broken: "Broken",
  retired: "Retired",
}

export async function OwnerEquipmentDetailPage({
  facilityId,
  roomId,
  equipmentId,
  canManageEquipment = false,
}: OwnerEquipmentDetailPageProps) {
  const data = await getEquipmentDetailPageData(facilityId, roomId, equipmentId)
  const equipmentListBackHref = getRoomEquipmentHref(
    data.facility?.slug ?? facilityId,
    data.room?.slug ?? roomId
  )

  if (!data.equipment && !data.errorMessage) {
    notFound()
  }

  if (!data.facility || !data.room || !data.equipment) {
    return (
      <PageShell
        back={
          <FacilityTrail
            links={[{ label: "Equipment", href: equipmentListBackHref }]}
            current="Equipment not available"
          />
        }
        title="Equipment not available"
        description="The requested equipment record could not be loaded."
      >
        <Alert variant="destructive">
          <AlertTitle>Equipment data could not be loaded</AlertTitle>
          <AlertDescription>
            {data.errorMessage ?? "The requested equipment was not found."}
          </AlertDescription>
        </Alert>
      </PageShell>
    )
  }

  const { facility, room, equipment } = data

  return (
    <PageShell
      back={
        <FacilityTrail
          current={equipment.name}
          links={[
            { label: facility.name, href: getFacilityHref(facility.slug) },
            { label: room.name, href: getRoomHref(facility.slug, room.slug) },
            { label: "Equipment", href: equipmentListBackHref },
          ]}
        />
      }
      title={equipment.name}
      actions={
        <>
          <StatusBadge status={equipment.status} showDot />
          {canManageEquipment && (
            <FormPanel
              mode="add"
              title="Report equipment issue"
              trigger="Report issue"
            >
              <ManagerActionForm
                action={reportEquipmentIssue}
                submitLabel="Send to owner"
                pendingLabel="Sending"
                successMessage="Equipment issue sent"
              >
                <input type="hidden" name="equipmentId" value={equipment.id} />

                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <FormSelect
                    id="status"
                    name="status"
                    defaultValue={equipment.status}
                    options={Object.entries(statusLabels).map(
                      ([value, label]) => ({
                        value,
                        label,
                      })
                    )}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="issue">Issue</Label>
                  <Textarea
                    id="issue"
                    name="issue"
                    className="min-h-28"
                    placeholder="What changed with this equipment?"
                    required
                  />
                </div>
              </ManagerActionForm>
            </FormPanel>
          )}
        </>
      }
    >
      {data.errorMessage && (
        <Alert variant="destructive">
          <AlertTitle>Equipment data could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      )}
      <div className="facility-panels grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="grid min-w-0 gap-4">
          <Facts
            title="Equipment details"
            items={[
              ["Equipment code", equipment.code],
              ["Serial number", equipment.serial],
              ["Category", equipment.category],
              ["Brand", equipment.brand],
              ["Model", equipment.model],
            ]}
          >
            <p className="text-[13px] wrap-anywhere text-muted-foreground">
              {equipment.description}
            </p>
          </Facts>
          <Facts
            title="Purchase & records"
            items={[
              ["Purchase cost", equipment.costLabel],
              ["Purchased", equipment.purchasedAtLabel],
              ["Created", equipment.createdAtLabel],
              ["Last updated", equipment.updatedAtLabel],
            ]}
          />
        </div>
        <div className="grid min-w-0 gap-4">
          <Card className="gap-2 px-5">
            <CardTitle>Maintenance note</CardTitle>
            <p className="text-sm wrap-anywhere whitespace-pre-wrap text-muted-foreground">
              {equipment.note || "No maintenance note recorded."}
            </p>
          </Card>
          <OwnerEquipmentIssueReportsCard
            issueReports={data.issueReports}
            statusLabels={statusLabels}
          />
        </div>
      </div>
    </PageShell>
  )
}
