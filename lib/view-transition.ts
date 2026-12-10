import { flushSync } from "react-dom"

const REVEAL_DURATION_MS = 620

/**
 * Runs `update` so that the new look grows out of `origin` as a circle.
 * Falls back to a plain update without the View Transitions API or when the
 * user asks for reduced motion.
 */
export function revealFrom(origin: Element, update: () => void) {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches

  if (!("startViewTransition" in document) || reduceMotion) {
    update()
    return
  }

  const rect = origin.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  const transition = document.startViewTransition(() => flushSync(update))

  void transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${radius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: REVEAL_DURATION_MS,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    )
  })
}
