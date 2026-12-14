import Page from "@/app/(main)/staffs/[staffId]/edit/page"
import { FormPanel } from "@/components/EditorPanel"
import type { ComponentProps } from "react"

export default function Editor(props: ComponentProps<typeof Page>) {
  return (
    <FormPanel mode="edit" title="Edit staff">
      <Page {...props} />
    </FormPanel>
  )
}
