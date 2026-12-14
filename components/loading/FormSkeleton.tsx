import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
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
  editing = false,
  title,
  description,
  children,
}: {
  editing?: boolean
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <SkeletonPage
      label={`Loading ${title} form`}
      title={title}
      description={description}
      back={<BreadcrumbSkeleton depth={editing ? 3 : 2} />}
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
}: {
  title: string
  description: string
  variant: "voucher"
}) {
  return (
    <SkeletonPage
      label={`Loading ${title} form`}
      title={title}
      description={description}
      back
    >
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <VoucherFields />
          <FormActions className="flex-col rounded-2xl border bg-card p-3 max-sm:*:w-full sm:flex-row sm:justify-end" />
        </div>
        <aside className="grid gap-3 lg:sticky lg:top-8">
          <SkeletonCard>
            <SkeletonCardHeader actions={1} />
            <CardContent className="grid gap-3">
              <Skeleton className="h-[7.625rem] rounded-2xl" />
              <SkeletonLine className="w-5/6" />
              <SkeletonLine className="w-2/3" />
              <SkeletonLine className="w-3/4" />
              <Skeleton className="h-4" />
            </CardContent>
          </SkeletonCard>
        </aside>
      </div>
    </SkeletonPage>
  )
}
