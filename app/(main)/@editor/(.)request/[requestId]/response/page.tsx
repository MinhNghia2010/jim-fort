import Page from "@/app/(main)/request/[requestId]/response/page"
import { FormPanel } from "@/components/EditorPanel"
import type { ComponentProps } from "react"

export default function Editor(props: ComponentProps<typeof Page>) {
  return (
    <FormPanel mode="add" title="Create PT setup response">
      <Page {...props} />
    </FormPanel>
  )
}
