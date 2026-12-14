import { BreadcrumbSkeleton } from "@/components/loading/BreadcrumbSkeleton"
import {
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { Skeleton, SkeletonLine } from "@/components/loading/Skeleton"
import { Card, CardContent, CardFooter } from "@/components/ui/card"

function FieldPair() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SkeletonField />
      <SkeletonField />
    </div>
  )
}

export function FacilityFormSkeleton({
  equipment = false,
}: {
  equipment?: boolean
}) {
  return (
    <SkeletonPage
      label={equipment ? "Loading equipment form" : "Loading room form"}
      title={equipment ? "Add equipment" : "Add room"}
      description={
        equipment
          ? "Create an individual machine record with its identifiers, purchase details, and initial status."
          : "Create a room and set its initial operating status."
      }
      back={<BreadcrumbSkeleton depth={equipment ? 4 : 3} />}
    >
      <Card
        className={
          equipment ? "mx-auto w-full max-w-5xl" : "mx-auto w-full max-w-3xl"
        }
      >
        <SkeletonCardHeader />
        <CardContent className="flex flex-col gap-5">
          <FieldPair />
          {equipment ? (
            <>
              <FieldPair />
              <SkeletonLine lineClassName="-my-2 h-5" className="w-24" />
              <FieldPair />
              <SkeletonField />
              <SkeletonLine lineClassName="-my-2 h-5" className="w-36" />
              <FieldPair />
              <SkeletonField tall />
              <SkeletonField tall />
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <SkeletonLine className="w-24" />
              <Skeleton className="h-28 w-full rounded-2xl" />
            </div>
          )}
        </CardContent>
        <CardFooter className="justify-end">
          <Skeleton className={equipment ? "h-10 w-44" : "h-10 w-32"} />
        </CardFooter>
      </Card>
    </SkeletonPage>
  )
}
