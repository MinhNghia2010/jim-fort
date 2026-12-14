import {
  DirectoryFormSkeleton,
  StaffFields,
} from "@/components/loading/FormSkeleton"

export default function Loading() {
  return (
    <DirectoryFormSkeleton
      editing
      title="Edit Staff"
      description="Review the selected staff profile in an edit-ready layout."
    >
      <StaffFields />
    </DirectoryFormSkeleton>
  )
}
