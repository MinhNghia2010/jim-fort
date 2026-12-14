import Page from "@/app/(main)/vouchers/create/page"
import { FormPanel } from "@/components/EditorPanel"

export default function Editor() {
  return (
    <FormPanel mode="add" title="Add voucher">
      <Page />
    </FormPanel>
  )
}
