import { Fragment } from "react"

const MAX_ANIMATED_LENGTH = 48
const CHAR_STAGGER_MS = 20
const MAX_STAGGER_STEPS = 15
// Start inside the mask when replacing a visible title to avoid a blank frame.
const REPLACEMENT_OFFSET_MS = 120

/**
 * Page title whose letters slide up out of a mask, one after another.
 * Screen readers get the plain text; the animated letters are hidden from
 * them. Long titles (names, notes) render as plain text.
 */
export function AnimatedTitle({
  text,
  mode = "enter",
}: {
  text: string
  mode?: "enter" | "replace" | "static"
}) {
  const animate = mode !== "static"
  const offset = mode === "replace" ? REPLACEMENT_OFFSET_MS : 0
  if (text.length > MAX_ANIMATED_LENGTH) {
    return (
      <span className={animate ? "inline-block animate-rise" : "inline-block"}>
        {text}
      </span>
    )
  }

  let index = 0
  const words = text.split(" ")

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <Fragment key={`${word}-${wordIndex}`}>
            {wordIndex > 0 ? " " : null}
            <span className="title-word">
              {Array.from(word).map((char, charIndex) => {
                const delay =
                  Math.min(index++, MAX_STAGGER_STEPS) * CHAR_STAGGER_MS -
                  offset

                return (
                  <span
                    key={charIndex}
                    className={animate ? "title-char" : "inline-block"}
                    style={
                      animate ? { animationDelay: `${delay}ms` } : undefined
                    }
                  >
                    {char}
                  </span>
                )
              })}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  )
}
