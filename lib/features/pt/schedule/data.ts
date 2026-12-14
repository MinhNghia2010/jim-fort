import { getScheduleData } from "@/lib/features/shared/schedule/data"

export function getPtScheduleData(selectedMonth: Date, nextMonth: Date) {
  return getScheduleData("member_id", selectedMonth, nextMonth)
}
