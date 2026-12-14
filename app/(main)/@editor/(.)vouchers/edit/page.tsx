import Page from "@/app/(main)/vouchers/edit/page"
import { FormPanel } from "@/components/EditorPanel"
import type { ComponentProps } from "react"

export default function Editor(props: ComponentProps<typeof Page>) {
  return (
    <FormPanel mode="edit" title="Edit voucher">
      <Page {...props} />
    </FormPanel>
  )
}
