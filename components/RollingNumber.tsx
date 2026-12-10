import type { CSSProperties } from "react"

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
const DIGIT_STAGGER_MS = 40

/**
 * Shows a formatted number whose digits roll into place like an odometer.
 * Works on any formatted string ("12.500.000 ₫", "2.0%", "1,284"): digits
 * roll, everything else stays put. Screen readers read the plain value.
 */
export function RollingNumber({
  value,
  delay = 0,
}: {
  value: string | number
  /** Extra wait in ms before the first digit moves. */
  delay?: number
}) {
  const text = String(value)
  let digitIndex = 0

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="tabular-nums select-none">
        {Array.from(text).map((char, index) => {
          if (char < "0" || char > "9") {
            return <span key={index}>{char}</span>
          }

          const style = {
            "--digit": char,
            animationDelay: `${delay + digitIndex++ * DIGIT_STAGGER_MS}ms`,
          } as CSSProperties

          return (
            <span key={index} className="roll-col">
              <span className="invisible">{char}</span>
              <span className="roll-strip" style={style}>
                {DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </>
  )
}
