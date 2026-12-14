import Page from "@/app/(main)/profile/[username]/edit/page"
import { FormPanel } from "@/components/EditorPanel"

export default function Editor() {
  return (
    <FormPanel mode="edit" title="Edit profile">
      <Page />
    </FormPanel>
  )
}
