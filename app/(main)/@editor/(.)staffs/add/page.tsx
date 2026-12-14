import Page from "@/app/(main)/staffs/add/page"
import { FormPanel } from "@/components/EditorPanel"

export default function Editor() {
  return (
    <FormPanel mode="add" title="Add staff">
      <Page />
    </FormPanel>
  )
}
