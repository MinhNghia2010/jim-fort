import type { ReactNode } from "react"

import {
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

function FieldCard({ children }: { children: ReactNode }) {
  return (
    <SkeletonCard>
      <SkeletonCardHeader />
      <CardContent className="flex flex-col gap-5">{children}</CardContent>
    </SkeletonCard>
  )
}

function FieldRow({
  columns = 2,
  staff = false,
}: {
  columns?: 2 | 3
  staff?: boolean
}) {
  const layout = staff
    ? { 2: "md:grid-cols-2", 3: "md:grid-cols-3" }
    : { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }
  return (
    <div className={cn("grid gap-4", layout[columns])}>
      {Array.from({ length: columns }, (_, index) => (
        <SkeletonField key={index} />
      ))}
    </div>
  )
}

export function FieldWithHint({ tall = false }: { tall?: boolean }) {
  return (
    <div className="grid gap-2">
      <SkeletonField tall={tall} />
      <SkeletonLine className="w-3/4" />
    </div>
  )
}

export function FormActions({ className }: { className: string }) {
  return (
    <div className={cn("flex gap-2", className)}>
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-10 w-32" />
    </div>
  )
}

export function DirectoryFormSkeleton({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <SkeletonPage
      label={`Loading ${title} form`}
      title={title}
      description={description}
      back
      eyebrow
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <FieldCard>
          {children}
          <FormActions className="-mt-2 flex-col max-sm:*:w-full sm:flex-row" />
        </FieldCard>
        <div className="rounded-2xl border bg-card px-4 py-3">
          <SkeletonLine className="w-40" />
          <SkeletonLine className="w-full" />
          <SkeletonLine className="w-3/4" />
        </div>
      </div>
    </SkeletonPage>
  )
}

export function StaffFields({ addFor }: { addFor?: "owner" | "manager" }) {
  return (
    <>
      {addFor === "owner" && (
        <div className="grid gap-4 md:grid-cols-2">
          <FieldWithHint />
          <SkeletonField />
        </div>
      )}
      {addFor === "manager" && <SkeletonField />}
      <FieldRow staff />
      <FieldRow staff columns={3} />
      <FieldWithHint tall />
    </>
  )
}

function PlanFields({ edit }: { edit: boolean }) {
  return (
    <>
      {edit && (
        <FieldCard>
          <SkeletonField />
        </FieldCard>
      )}
      <FieldCard>
        <SkeletonField />
        <div className="grid gap-4 sm:grid-cols-2">
          <SkeletonField />
        </div>
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldWithHint />
          <FieldWithHint />
        </div>
        <SkeletonField tall />
      </FieldCard>
      <FieldCard>
        <FieldRow />
        <SkeletonField />
      </FieldCard>
      <FieldCard>
        <div className="grid gap-2 sm:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-11 rounded-2xl" />
          ))}
        </div>
      </FieldCard>
      <FieldCard>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} className="h-12 rounded-2xl" />
          ))}
        </div>
        <SkeletonField />
      </FieldCard>
    </>
  )
}

function VoucherFields() {
  return (
    <>
      <FieldCard>
        <FieldRow />
        <FieldWithHint />
      </FieldCard>
      <FieldCard>
        <FieldRow />
        <FieldRow columns={3} />
      </FieldCard>
    </>
  )
}

export function FormSkeleton({
  title,
  description,
  variant,
}: {
  title: string
  description: string
  variant: "create-plan" | "edit-plan" | "voucher"
}) {
  const plan = variant !== "voucher"
  return (
    <SkeletonPage
      label={`Loading ${title} form`}
      title={title}
      description={description}
      back
    >
      <div
        className={cn(
          "grid items-start gap-6",
          plan
            ? "lg:grid-cols-[minmax(0,1fr)_23rem]"
            : "lg:grid-cols-[1fr_22rem]"
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          {plan ? (
            <PlanFields edit={variant === "edit-plan"} />
          ) : (
            <VoucherFields />
          )}
          <FormActions className="flex-col rounded-2xl border bg-card p-3 max-sm:*:w-full sm:flex-row sm:justify-end" />
        </div>
        <aside className="grid gap-3 lg:sticky lg:top-8">
          {plan && (
            <div>
              <SkeletonLine className="h-4 w-36" lineClassName="h-7" />
              <SkeletonLine className="w-full" />
              <SkeletonLine className="w-1/3" />
            </div>
          )}
          <SkeletonCard>
            <SkeletonCardHeader actions={1} />
            <CardContent className="grid gap-3">
              <Skeleton
                className={
                  plan ? "h-[4.25rem] rounded-2xl" : "h-[7.625rem] rounded-2xl"
                }
              />
              <SkeletonLine className="w-5/6" />
              <SkeletonLine className="w-2/3" />
              <SkeletonLine className="w-3/4" />
              <Skeleton className={plan ? "h-16 rounded-2xl" : "h-4"} />
            </CardContent>
          </SkeletonCard>
        </aside>
      </div>
    </SkeletonPage>
  )
}
