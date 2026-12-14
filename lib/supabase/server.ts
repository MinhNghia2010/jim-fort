import { cache } from "react"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

// Keep diagnostics free of user IDs, query filters, request bodies and credentials.
const timedFetch: typeof fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  const start = performance.now()
  try {
    return await fetch(input, init)
  } finally {
    const ms = Math.round(performance.now() - start)
    if (ms >= 500) {
      const table = url.pathname.match(/^\/rest\/v1\/(\w+)/)?.[1] ?? "auth"
      console.info(`[Supabase] ${table} ${ms}ms`)
    }
  }
}

/**
 * React resets this memoization for every server request. Nested layouts and
 * page loaders can therefore reuse one cookie-bound client without sharing it
 * between users.
 */
export const createClient = cache(async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global:
        process.env.NODE_ENV === "development" ? { fetch: timedFetch } : {},
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
})
