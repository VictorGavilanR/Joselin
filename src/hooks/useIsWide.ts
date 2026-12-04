import { useSyncExternalStore } from 'react'

// Wide enough for the long placeholder of a list's search field.
const WIDE_QUERY = '(min-width: 40rem)'

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Whether the screen is at least 40rem wide; follows resizing. */
export const useIsWide = () =>
  useSyncExternalStore(subscribeToWidth, () => window.matchMedia(WIDE_QUERY).matches)
