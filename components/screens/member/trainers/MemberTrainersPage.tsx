import { Dumbbell } from "lucide-react"
import { RecordsTable } from "@/components/table/RecordsTable"
import { PageShell } from "@/components/PageShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { createClient } from "@/lib/supabase/server"

type FacilityPtRow = {
  facility_id: string
  pt_id: string
  created_at: string
  gym_facilities: { name: string | null } | null
  users: {
    full_name: string | null
    phone: string | null
    avatar_url: string | null
  } | null
}

export async function MemberTrainersPage() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("facility_pts")
    .select(
      "facility_id,pt_id,created_at,gym_facilities(name),users:pt_id(full_name,phone,avatar_url)"
    )
    .order("created_at", { ascending: true })

  const trainers = (data ?? []) as unknown as FacilityPtRow[]

  const directory = new Map<
    string,
    { trainer: FacilityPtRow; facilities: string[] }
  >()
  for (const trainer of trainers) {
    const entry = directory.get(trainer.pt_id) ?? { trainer, facilities: [] }
    entry.facilities.push(trainer.gym_facilities?.name ?? "Gym facility")
    directory.set(trainer.pt_id, entry)
  }
  return (
    <PageShell
      title="Trainers"
      description="Find personal trainers at the gyms where you’ve had a membership."
    >
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Trainers could not be loaded</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {trainers.length ? (
        <RecordsTable
          title="Trainer directory"
          noun="trainers"
          initialSort="name_asc"
          columns={[
            { key: "name", label: "Trainer" },
            { key: "facility", label: "Facilities" },
            { key: "phone", label: "Phone" },
          ]}
          summary={[
            {
              label: "Trainers",
              tag: "all",
              caption: "Across your gyms",
              action: "View all",
            },
            {
              label: "One gym",
              tag: "single",
              caption: "At one of your gyms",
              action: "View trainers",
            },
            {
              label: "Multiple gyms",
              tag: "multiple",
              caption: "At two or more gyms",
              action: "View shared trainers",
            },
            {
              label: "Phone listed",
              tag: "phone",
              caption: "With a contact number",
              action: "View contacts",
            },
          ]}
          rows={Array.from(directory.values(), ({ trainer, facilities }) => ({
            id: trainer.pt_id,
            href: "/trainers/" + trainer.pt_id,
            tags: [
              facilities.length > 1 ? "multiple" : "single",
              trainer.users?.phone ? "phone" : "",
            ],
            fields: {
              name: {
                text: trainer.users?.full_name ?? "Trainer",
                avatar: trainer.users?.avatar_url ?? null,
              },
              facility: { text: facilities.join(", ") },
              phone: { text: trainer.users?.phone || "Not listed" },
            },
          }))}
        />
      ) : !error ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dumbbell />
            </EmptyMedia>
            <EmptyTitle>No trainers available yet</EmptyTitle>
            <EmptyDescription>
              Trainers appear once your gym adds them to its roster.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
    </PageShell>
  )
}
