import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"
import { PageShell } from "@/components/PageShell"
import { WorkoutPlanner } from "@/components/screens/member/workouts/WorkoutPlanner"
import { getWorkout } from "@/lib/features/member/workouts/data"
import { Alert, AlertDescription } from "@/components/ui/alert"

async function MemberWorkouts() {
  const { plan, error } = await getWorkout()
  return (
    <PageShell title="AI Workouts">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>
            Could not load your workout. Refresh to try again.
          </AlertDescription>
        </Alert>
      ) : (
        <WorkoutPlanner initial={plan} />
      )}
    </PageShell>
  )
}
export default async function Page() {
  return renderRolePage(await getAuthenticatedRole(), {
    member: <MemberWorkouts />,
  })
}
