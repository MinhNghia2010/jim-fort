import { Badge } from "@/components/ui/badge"
import {
  formatSubscriptionLabel,
  formatSubscriptionSlot,
  type SubscriptionTimeSlot,
} from "@/lib/features/shared/subscriptions/detail-utils"

export type ManagerRequestPreference = {
  sessions_per_week: number
  preferred_pt: { full_name: string | null } | null
  preferred_pt_gender: string
  experience_level: string
  training_goal: string | null
  notes: string | null
  membership_pt_preference_time_slots: SubscriptionTimeSlot[] | null
}

type ManagerRequestPreferencesProps = {
  preference: ManagerRequestPreference | null
  slots: readonly SubscriptionTimeSlot[]
}

export function ManagerRequestPreferences({
  preference,
  slots,
}: ManagerRequestPreferencesProps) {
  if (!preference) {
    return (
      <p className="text-sm text-muted-foreground">
        No training preferences submitted.
      </p>
    )
  }

  const details = [
    { label: "Sessions per week", value: preference.sessions_per_week },
    {
      label: "Preferred trainer",
      value: preference.preferred_pt?.full_name ?? "No preference",
    },
    {
      label: "Trainer gender",
      value: formatSubscriptionLabel(preference.preferred_pt_gender),
    },
    {
      label: "Experience",
      value: formatSubscriptionLabel(preference.experience_level),
    },
    {
      label: "Training goal",
      value: preference.training_goal ?? "Not recorded",
    },
    { label: "Member notes", value: preference.notes ?? "No notes" },
  ]

  return (
    <div className="grid gap-4">
      <dl className="grid gap-4 @md:grid-cols-2">
        {details.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-medium text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-1 text-sm wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-2 border-t pt-4">
        <h3 className="text-sm font-medium">Member availability</h3>
        {slots.length ? (
          <ul role="list" className="flex flex-wrap gap-2">
            {slots.map((slot) => (
              <li key={formatSubscriptionSlot(slot)}>
                <Badge variant="secondary">
                  {formatSubscriptionSlot(slot)}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No availability slots saved.
          </p>
        )}
      </div>
    </div>
  )
}
