import { Suspense, type ReactNode } from "react"

import CatalogLoading from "./CatalogLoading"

// Share the boundary so tab switches keep the current catalog visible.
export default function CatalogLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<CatalogLoading />}>{children}</Suspense>
}
