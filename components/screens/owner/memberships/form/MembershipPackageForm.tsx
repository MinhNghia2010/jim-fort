"use client"

import { useActionState, useState, useTransition } from "react"
import { useSearchParams } from "next/navigation"
import { EditorPanel } from "@/components/ui/editor-panel"
import { Dialog } from "radix-ui"
import { Loader2, Plus } from "lucide-react"

import {
  archiveMembershipPackage,
  createMembershipPackage,
  deleteMembershipPackage,
  updateMembershipPackage,
} from "@/app/(main)/memberships/actions"
import { DatePickerInput } from "@/components/DatePickerInput"
import { DeleteConfirmationButton } from "@/components/DeleteConfirmationButton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import {
  initialMembershipFormState,
  type MembershipPackageFormData,
  type MembershipPackageFormValues,
} from "@/lib/features/owner/memberships/form/types"
import type { MembershipPlanView } from "../OwnerMembershipsPage"
import { MembershipRoomSelector } from "./MembershipRoomSelector"

export function openMembershipPlan(id: string) {
  const url = new URL(window.location.href)
  url.searchParams.set("plan", id)
  window.history.pushState({ membershipPanel: true }, "", url)
}

function closePlan() {
  // Only pop entries opened from this list. A shared URL can be the first page.
  if (window.history.state?.membershipPanel) {
    window.history.back()
    return
  }
  const url = new URL(window.location.href)
  url.searchParams.delete("plan")
  window.history.replaceState(null, "", url)
}

interface EditorProps {
  data: MembershipPackageFormData
  plans: readonly MembershipPlanView[]
  facilityFilter: string
}

export function MembershipPackageForm({
  data,
  plans,
  facilityFilter,
}: EditorProps) {
  const id = useSearchParams().get("plan")
  // Preserve the outgoing panel while Radix runs its exit animation.
  const [lastId, setLastId] = useState(id)
  if (id && id !== lastId) setLastId(id)
  const selection = id ?? lastId
  const adding = selection === "add"
  const plan = plans.find((item) => item.id === selection)
  const initial = adding
    ? {
        ...data.defaultValues,
        facilityId:
          facilityFilter === "all"
            ? data.defaultValues.facilityId
            : facilityFilter,
      }
    : data.packages.find((item) => item.id === selection)

  return (
    <Dialog.Root
      open={!!id}
      onOpenChange={(open) => {
        if (!open) closePlan()
      }}
    >
      <EditorPanel
        mode={adding ? "add" : "edit"}
        title={
          adding ? "Add membership plan" : (plan?.name ?? "Plan unavailable")
        }
        onCloseAutoFocus={(event) => {
          const trigger =
            document.getElementById(`membership-plan-${selection}`) ??
            document.getElementById("membership-plan-add")
          if (trigger) {
            event.preventDefault()
            trigger.focus({ preventScroll: true })
          }
        }}
      >
        {initial ? (
          <PlanFields
            key={selection}
            initial={initial}
            data={data}
            plan={plan}
          />
        ) : (
          <p className="p-5">This membership plan is no longer available.</p>
        )}
      </EditorPanel>
    </Dialog.Root>
  )
}

function PlanFields({
  initial,
  data,
  plan,
}: {
  initial: MembershipPackageFormValues
  data: MembershipPackageFormData
  plan?: MembershipPlanView
}) {
  const [draft, setDraft] = useState(initial)
  const [archiving, startArchive] = useTransition()
  const [state, submit, saving] = useActionState(
    initial.id ? updateMembershipPackage : createMembershipPackage,
    initialMembershipFormState
  )
  const pending = saving || archiving
  const pt = draft.planKind === "pt"
  const rooms = data.rooms.filter(
    (room) => room.facilityId === draft.facilityId
  )
  const update = (changes: Partial<MembershipPackageFormValues>) =>
    setDraft((current) => ({ ...current, ...changes }))
  return (
    <form action={submit} className="flex min-h-0 flex-col">
      <input type="hidden" name="id" value={initial.id} />
      <input type="hidden" name="packageId" value={initial.id} />
      {draft.roomIds.map((id) => (
        <input key={id} type="hidden" name="roomIds" value={id} />
      ))}
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5">
        {plan && (
          <div className="mb-5 flex items-center gap-4 border-b py-5">
            <span
              aria-hidden="true"
              className="grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-bold"
              style={{
                backgroundColor: `color-mix(in srgb, ${plan.color} 25%, var(--background))`,
              }}
            >
              {plan.name
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word[0])
                .join("")
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{plan.facilityName}</p>
              <p className="text-xs text-muted-foreground">
                {plan.activeMembers} active members · {plan.revenueLabel}{" "}
                revenue
              </p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 gap-3.5 min-[420px]:grid-cols-2 [&_[data-slot=input-group]]:rounded-[14px] [&_input]:rounded-[14px] [&_input]:font-normal [&_input]:text-foreground [&_label]:flex [&_label]:min-w-0 [&_label]:flex-col [&_label]:gap-1.5 [&_label]:text-xs [&_label]:font-semibold [&_label]:text-muted-foreground [&_select]:rounded-[14px] [&_select]:font-normal [&_select]:text-foreground [&_textarea]:font-normal [&_textarea]:text-foreground">
          <label className="col-span-full">
            Plan name
            <Input
              name="name"
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="Elite 1 Year"
              required
            />
          </label>
          <label>
            Facility
            <NativeSelect
              className="w-full"
              name="facilityId"
              required
              value={draft.facilityId}
              onChange={(e) =>
                update({ facilityId: e.target.value, roomIds: [] })
              }
            >
              {data.facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label>
            Status
            <NativeSelect
              className="w-full"
              name="status"
              value={draft.status}
              disabled={initial.status === "archived"}
              onChange={(e) =>
                update({
                  status: e.target.value === "active" ? "active" : "inactive",
                })
              }
            >
              {initial.status === "archived" ? (
                <option value="archived">Archived</option>
              ) : (
                <>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </>
              )}
            </NativeSelect>
          </label>
          {initial.status === "archived" && (
            <input type="hidden" name="status" value="archived" />
          )}
          <label>
            Package type
            <NativeSelect
              className="w-full"
              name="planKind"
              value={draft.planKind}
              onChange={(e) =>
                update({ planKind: e.target.value === "pt" ? "pt" : "access" })
              }
            >
              <option value="access">Facility access</option>
              <option value="pt">Personal training</option>
            </NativeSelect>
          </label>
          <label>
            {pt ? "Session count" : "Duration (days)"}
            <Input
              name={pt ? "sessionCount" : "durationDays"}
              type="number"
              min="1"
              required
              value={pt ? draft.sessionCount : draft.durationDays}
              onChange={(e) =>
                update(
                  pt
                    ? { sessionCount: e.target.value }
                    : { durationDays: e.target.value }
                )
              }
            />
          </label>
          <label className="col-span-full">
            Price (USD)
            <Input
              name="price"
              type="number"
              min="0"
              step="0.01"
              required
              value={draft.price}
              onChange={(e) => update({ price: e.target.value })}
            />
          </label>
          <div>
            <label className="mb-1.5" htmlFor="plan-start">
              Release date
            </label>
            <DatePickerInput
              id="plan-start"
              name="releaseDate"
              ariaLabel="Release date"
              value={draft.releaseDate}
              onChange={(releaseDate) => update({ releaseDate })}
            />
          </div>
          <div>
            <label className="mb-1.5" htmlFor="plan-end">
              End date
            </label>
            <DatePickerInput
              id="plan-end"
              name="endDate"
              ariaLabel="End date"
              min={draft.releaseDate || undefined}
              value={draft.endDate}
              onChange={(endDate) => update({ endDate })}
            />
          </div>
          <label className="col-span-full">
            Description
            <Textarea
              name="description"
              className="min-h-20 rounded-[14px]"
              value={draft.description}
              placeholder="What does this plan include?"
              onChange={(e) => update({ description: e.target.value })}
            />
          </label>
        </div>
        <fieldset className="mt-4 min-w-0">
          <legend className="mb-2 text-xs font-semibold text-muted-foreground">
            Room access
          </legend>
          <MembershipRoomSelector
            rooms={rooms}
            selectedRoomIds={draft.roomIds}
            onChange={(roomIds) => update({ roomIds })}
          />
        </fieldset>
        {plan && (
          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
            {initial.status !== "archived" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  startArchive(async () => {
                    const payload = new FormData()
                    payload.set("packageId", initial.id)
                    await archiveMembershipPackage(payload)
                  })
                }
                disabled={pending}
              >
                Archive plan
              </Button>
            )}
            <DeleteConfirmationButton
              action={deleteMembershipPackage}
              description={`Permanently delete ${plan.name} and its room access? Plans with subscription history must be archived instead.`}
              inputName="packageId"
              inputValue={plan.id}
              title="Delete membership plan?"
              successMessage="Membership plan deleted"
              onDeleteSuccess={closePlan}
              disabled={pending}
            />
          </div>
        )}
      </div>
      <footer className="shrink-0 border-t px-5 py-4">
        {(state.error || !data.facilities.length) && (
          <p role="alert" className="mb-3 text-destructive">
            {state.error || "Add a facility before creating a plan."}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Dialog.Close asChild>
            <Button type="button" variant="outline" disabled={pending}>
              Cancel
            </Button>
          </Dialog.Close>
          <Button
            type="submit"
            disabled={pending || !data.facilities.length}
            className="bg-[var(--pill)] text-[var(--on-pill)] hover:bg-[var(--pill)] hover:opacity-90"
          >
            {pending ? <Loader2 className="animate-spin" /> : !plan && <Plus />}
            {pending ? "Saving" : plan ? "Save changes" : "Add plan"}
          </Button>
        </div>
      </footer>
    </form>
  )
}
