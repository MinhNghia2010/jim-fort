import { SkeletonPage } from "@/components/loading/PageSkeletons"

export default function Loading() {
  return (
    <SkeletonPage label="Loading revenue" title="Revenue">
      <div className="flex flex-wrap gap-3">
        <div className="skeleton h-10 w-52 rounded-full" />
        <div className="skeleton h-10 w-52 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="skeleton h-40 rounded-card first:max-md:col-span-2"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {[8, 4, 7, 5].map((span) => (
          <div
            key={span}
            className={
              "skeleton h-[430px] rounded-card " +
              {
                8: "lg:col-span-8",
                4: "lg:col-span-4",
                7: "lg:col-span-7",
                5: "lg:col-span-5",
              }[span]
            }
          />
        ))}
      </div>
    </SkeletonPage>
  )
}
