import { FieldWithHint, FormActions } from "@/components/loading/FormSkeleton"
import {
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonField,
  SkeletonPage,
} from "@/components/loading/PageSkeletons"
import { SkeletonLine } from "@/components/loading/Skeleton"
import { CardContent } from "@/components/ui/card"

export default function Loading() {
  return (
    <SkeletonPage
      label="Loading member form"
      title="Create member"
      description="Set up a member login and select their first membership plan."
      back="Members"
    >
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.5fr)]">
        <SkeletonCard>
          <SkeletonCardHeader description={false} className="border-b pb-4" />
          <CardContent className="@container grid gap-5">
            <div>
              <SkeletonLine className="w-36" lineClassName="mb-1.5 h-6" />
              <div className="grid gap-5 @md:grid-cols-2">
                <SkeletonField />
                <SkeletonField />
                <SkeletonField />
                <FieldWithHint />
              </div>
            </div>
            <div className="border-t pt-4">
              <SkeletonLine className="w-24" lineClassName="mb-1.5 h-6" />
              <FieldWithHint />
            </div>
            <FormActions className="-mt-2 justify-between border-t pt-4" />
          </CardContent>
        </SkeletonCard>
        <div className="grid min-w-0 gap-4">
          <SkeletonCard>
            <SkeletonCardHeader />
          </SkeletonCard>
          <SkeletonCard className="gap-0 py-0">
            <SkeletonCardHeader className="border-b py-4" description={false} />
            <div className="divide-y">
              {[0, 1, 2].map((index) => (
                <div key={index} className="px-4 py-3 sm:px-6">
                  <SkeletonLine className="w-40" />
                  <SkeletonLine className="w-5/6" />
                </div>
              ))}
            </div>
          </SkeletonCard>
        </div>
      </div>
    </SkeletonPage>
  )
}
