"use client"

import { useEffect, useState, type RefObject } from "react"

/**
 * Becomes `true` the first time the element scrolls into view and stays true.
 * Used to start chart and number animations only when the user can see them.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  rootMargin = "0px 0px -8% 0px"
) {
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const element = ref.current

    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin }
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [ref, rootMargin])

  return inView
}
