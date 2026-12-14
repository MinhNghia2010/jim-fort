import { notFound } from "next/navigation"
import { RoomActions } from "./FacilityViews"

import {
  getCreateEquipmentHref,
  getRoomEquipmentPageData,
  getRoomHref,
  getFacilityHref,
  getRoomEquipmentHref,
} from "@/app/(main)/facility/data"
import { FacilityTrail } from "./FacilityDirectoryLink"
import { PageShell } from "@/components/PageShell"
import { OwnerRoomEquipmentTable } from "@/components/screens/owner/facility/OwnerRoomEquipmentTable"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"

interface OwnerRoomEquipmentPageProps {
  facilityId: string
  roomId: string
  canAddEquipment?: boolean
}

export async function OwnerRoomEquipmentPage({
  facilityId,
  roomId,
  canAddEquipment = false,
}: OwnerRoomEquipmentPageProps) {
  const data = await getRoomEquipmentPageData(facilityId, roomId)

  if (!data.room && !data.errorMessage) {
    notFound()
  }

  const facilityNameLabel = data.facility?.name ?? "Facility"
  const roomName = data.room?.name ?? "Room"
  const roomBackHref = getRoomHref(data.facility?.slug ?? facilityId, roomId)

  return (
    <PageShell
      back={
        <FacilityTrail
          current="Equipment"
          links={[
            { label: facilityNameLabel, href: getFacilityHref(facilityId) },
            { label: roomName, href: roomBackHref },
          ]}
        />
      }
      title="Equipment"
      actions={
        data.room && (
          <RoomActions
            inventory
            roomHref={roomBackHref}
            inventoryHref={getRoomEquipmentHref(facilityId, roomId)}
            createHref={
              canAddEquipment
                ? getCreateEquipmentHref(facilityId, roomId)
                : undefined
            }
          />
        )
      }
    >
      {data.errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Equipment could not be loaded</AlertTitle>
          <AlertDescription>{data.errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="px-0">
          <OwnerRoomEquipmentTable
            equipments={data.equipments}
            facilitySlug={data.facility?.slug}
            roomSlug={data.room?.slug}
            canAddEquipment={canAddEquipment}
          />
        </CardContent>
      </Card>
    </PageShell>
  )
}
