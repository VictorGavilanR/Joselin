import { useEffect, useState } from 'react'

const DURATION_MS = 600

// Counts only the first time a summary is shown in this visit, not each time
// the user comes back to the page.
let hasCounted = false

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A number that counts up from zero once, shortly, on its first showing. The
 * final value keeps its room from the start (no layout shift) and is the only
 * one screen readers get. Reduced motion shows the value at once.
 */
function CountUp({ value }: { value: number }) {
  const [shouldCount] = useState(() => !hasCounted && value > 0 && !prefersReducedMotion())
  // The value it counts to; later changes are shown at once, without counting.
  const [target] = useState(value)
  // `null` once done (or when not counting): the live value is shown.
  const [shown, setShown] = useState<number | null>(shouldCount ? 0 : null)

  useEffect(() => {
    hasCounted = true
    if (!shouldCount) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / DURATION_MS, 1)
      // Ease-out: quick at first, slow near the end.
      const eased = 1 - (1 - progress) ** 3
      setShown(progress < 1 ? Math.round(eased * target) : null)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [shouldCount, target])

  if (shown === null) return value

  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-grid justify-items-end">
        {/* Reserves the final width, so the count does not move what is around. */}
        <span className="invisible col-start-1 row-start-1">{value}</span>
        <span className="col-start-1 row-start-1">{shown}</span>
      </span>
    </>
  )
}

export default CountUp
