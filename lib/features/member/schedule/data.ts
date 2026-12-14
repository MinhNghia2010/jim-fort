import { getScheduleData } from "@/lib/features/shared/schedule/data"

export function getMemberScheduleData(selectedMonth: Date, nextMonth: Date) {
  return getScheduleData("pt_id", selectedMonth, nextMonth)
}
