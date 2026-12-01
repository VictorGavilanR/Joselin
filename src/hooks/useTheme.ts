import { useSyncExternalStore } from 'react'
import { getResolvedTheme, getThemeChoice, setThemeChoice, subscribeTheme } from '../lib/theme.ts'

/** The device's theme choice and the theme it shows. */
export function useTheme() {
  const choice = useSyncExternalStore(subscribeTheme, getThemeChoice)
  const resolved = useSyncExternalStore(subscribeTheme, getResolvedTheme)
  return { choice, resolved, setChoice: setThemeChoice }
}
