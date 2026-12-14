import { DirectoryFormSkeleton } from "@/components/loading/FormSkeleton"
import { SkeletonField } from "@/components/loading/PageSkeletons"

export default function Loading() {
  return (
    <DirectoryFormSkeleton
      editing
      title="Edit Member"
      description="Update the member profile and login metadata."
    >
      <SkeletonField />
      <SkeletonField />
    </DirectoryFormSkeleton>
  )
}
