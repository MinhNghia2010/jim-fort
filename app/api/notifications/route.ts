import { getNotifications } from "@/app/(main)/notification-actions"

export async function GET() {
  return Response.json(await getNotifications(), {
    headers: { "Cache-Control": "private, no-store" },
  })
}
