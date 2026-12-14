import Page from "@/app/(main)/facility/[facilityId]/rooms/[roomId]/equipments/create/page"
import { FormPanel } from "@/components/EditorPanel"
import type { ComponentProps } from "react"

export default function Editor(props: ComponentProps<typeof Page>) {
  return (
    <FormPanel mode="add" title="Add equipment">
      <Page {...props} />
    </FormPanel>
  )
}
