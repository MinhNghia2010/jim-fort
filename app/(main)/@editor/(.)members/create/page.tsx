import Page from "@/app/(main)/members/create/page"
import { FormPanel } from "@/components/EditorPanel"

export default function Editor() {
  return (
    <FormPanel mode="add" title="Add member">
      <Page />
    </FormPanel>
  )
}
