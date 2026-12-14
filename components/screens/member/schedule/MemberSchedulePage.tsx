import { getMemberScheduleData } from "@/lib/features/member/schedule/data"
import { getWorkout } from "@/lib/features/member/workouts/data"
import { parseScheduleMonth } from "@/lib/features/shared/schedule/utils"
import { MemberScheduleView } from "./MemberScheduleView"

type MemberSchedulePageProps = {
  month?: string
}

export async function MemberSchedulePage({ month }: MemberSchedulePageProps) {
  const { year, monthIndex } = parseScheduleMonth(month)
  const selectedMonth = new Date(year, monthIndex, 1)
  const nextMonth = new Date(year, monthIndex + 1, 1)
  const [data, { plan }] = await Promise.all([
    getMemberScheduleData(selectedMonth, nextMonth),
    getWorkout(),
  ])

  return (
    <MemberScheduleView
      year={year}
      monthIndex={monthIndex}
      {...data}
      plan={plan}
    />
  )
}
