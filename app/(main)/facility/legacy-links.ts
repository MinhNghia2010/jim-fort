import { notFound, redirect } from "next/navigation"
import { getFacilityDirectory, getRoomEquipmentPageData } from "./data"
import {
  getFacilityHref,
  getRoomHref,
  getRoomEquipmentHref,
  getEquipmentHref,
  isLegacyId,
  resolveSegment,
} from "@/lib/facility-paths"

export type FacilitySearch = Promise<
  Record<string, string | string[] | undefined>
>

type Route =
  | "facility"
  | "room"
  | "equipment"
  | "inventory"
  | "createRoom"
  | "createEquipment"

// Resolve old bookmarks only inside the signed-in user's facility and room.
export async function redirectLegacyLink(
  route: Route,
  {
    facilityId,
    roomId,
    equipmentId,
  }: { facilityId: string; roomId?: string; equipmentId?: string },
  searchParams: FacilitySearch
) {
  const search = await searchParams
  const view =
    route === "inventory" && typeof search.view === "string"
      ? search.view
      : undefined
  if (![facilityId, roomId, equipmentId, view].some(isLegacyId)) return

  const facility = resolveSegment(await getFacilityDirectory(), facilityId)
  if (!facility) notFound()
  let path = getFacilityHref(facility.slug)
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (typeof value === "string") query.append(key, value)
    else value?.forEach((item) => query.append(key, item))
  }
  if (roomId) {
    const room = resolveSegment(facility.rooms, roomId)
    if (!room) notFound()
    path =
      route === "room"
        ? getRoomHref(facility.slug, room.slug)
        : getRoomEquipmentHref(facility.slug, room.slug)
    const target = equipmentId ?? view
    if (target) {
      const { equipments } = await getRoomEquipmentPageData(
        facility.slug,
        room.slug
      )
      const item = resolveSegment(equipments, target)
      if (equipmentId) {
        if (!item) notFound()
        path = getEquipmentHref(facility.slug, room.slug, item.slug)
      } else if (item) query.set("view", item.slug)
      else query.delete("view")
    }
  }
  if (route === "createRoom") path += "/rooms/create"
  if (route === "createEquipment") path += "/create"
  redirect(query.size ? path + "?" + query : path)
}
