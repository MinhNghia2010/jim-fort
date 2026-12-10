import { Fragment } from "react"

const MAX_ANIMATED_LENGTH = 48
const CHAR_STAGGER_MS = 18
const MAX_STAGGER_STEPS = 24

/**
 * Page title whose letters slide up out of a mask, one after another.
 * Screen readers get the plain text; the animated letters are hidden from
 * them. Long titles (names, notes) render as plain text.
 */
export function AnimatedTitle({ text }: { text: string }) {
  if (text.length > MAX_ANIMATED_LENGTH) {
    return <span className="inline-block animate-rise">{text}</span>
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
                  Math.min(index++, MAX_STAGGER_STEPS) * CHAR_STAGGER_MS

                return (
                  <span
                    key={charIndex}
                    className="title-char"
                    style={{ animationDelay: `${delay}ms` }}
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
