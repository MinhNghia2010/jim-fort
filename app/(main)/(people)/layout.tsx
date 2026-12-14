import { Suspense, type ReactNode } from "react"

import PeopleLoading from "./PeopleLoading"

// Keep the revealed directory visible during transitions between the two tabs.
// A loading.tsx inside either tab would reset this boundary on navigation.
export default function PeopleLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PeopleLoading />}>{children}</Suspense>
}
