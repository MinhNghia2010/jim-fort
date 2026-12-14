import { catalogTileClass } from "../Catalog"
import { Dialog } from "radix-ui"
import { EditorPanel } from "@/components/ui/editor-panel"
import { StatusBadge } from "@/components/StatusBadge"
import type { MembershipPlanView } from "./OwnerMembershipsPage"
import { openMembershipPlan } from "./form/MembershipPackageForm"

export function PlanTile({
  plan,
  canManage,
  total,
}: {
  plan: MembershipPlanView
  canManage: boolean
  total: number
}) {
  const share = total ? (plan.activeMembers / total) * 100 : 0
  const initials = plan.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
  const tile = (
    <button
      type="button"
      className={catalogTileClass}
      id={`membership-plan-${plan.id}`}
      aria-haspopup="dialog"
      onClick={canManage ? () => openMembershipPlan(plan.id) : undefined}
    >
      <span className="flex w-full items-start justify-between gap-2">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-[13px] bg-foreground/15 text-sm font-bold text-foreground/80"
        >
          {initials}
        </span>
        {plan.status !== "active" && (
          <StatusBadge
            status={plan.status}
            className="bg-foreground/5 px-2 py-1"
          />
        )}
      </span>
      <span className="mt-1 grid w-full gap-1">
        <strong
          className="truncate text-[15px] font-semibold text-foreground"
          title={plan.name}
        >
          {plan.name}
        </strong>
        <span className="truncate" title={plan.facilityName}>
          {plan.facilityName}
        </span>
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <strong className="text-[21px] font-semibold tracking-tight wrap-anywhere text-foreground">
          {plan.priceLabel}
        </strong>
        {plan.termLabel}
      </span>
      <span className="mt-auto grid w-full gap-2">
        <span className="flex justify-between gap-2">
          <span>
            <b className="text-foreground">
              {plan.activeMembers.toLocaleString("en-US")}
            </b>{" "}
            active
          </span>
          <span>{Number(share.toFixed(1))}% of enrollments</span>
        </span>
        <span className="h-[7px] overflow-hidden rounded-full bg-foreground/5">
          <span
            className="chart-progress block h-full rounded-full bg-success"
            style={{ width: share + "%" }}
          />
        </span>
      </span>
      <span className="flex w-full flex-wrap justify-between gap-1 border-t pt-3">
        <span>{plan.hasPt ? "Personal training" : "Gym access"}</span>
        <span>
          <b className="text-foreground">{plan.revenueLabel}</b> paid
        </span>
      </span>
    </button>
  )
  if (canManage) return tile
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{tile}</Dialog.Trigger>
      <EditorPanel title={plan.name} mode="edit">
        <div className="grid gap-5 overflow-y-auto p-5 wrap-anywhere">
          <div className="flex justify-between gap-3">
            <strong>{plan.facilityName}</strong>
            <StatusBadge status={plan.status} />
          </div>
          <p>{plan.description}</p>
          <dl className="grid grid-cols-2 gap-4 rounded-2xl bg-muted p-4">
            {[
              ["Price", plan.priceLabel],
              ["Term", plan.termLabel],
              ["Active members", plan.activeMembers],
              ["Paid revenue", plan.revenueLabel],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-lg font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <ul className="list-disc space-y-2 pl-4">
            {plan.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
      </EditorPanel>
    </Dialog.Root>
  )
}
