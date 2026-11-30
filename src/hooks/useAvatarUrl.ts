import { useEffect, useState } from 'react'
import { getAvatarUrl, SIGNED_URL_SECONDS } from '../services/avatar.ts'

// Renewed before it expires, so a photo shown later still loads.
const RENEW_MS = (SIGNED_URL_SECONDS - 10 * 60) * 1000

/**
 * Link to show the photo at `path`, or `null` to show the logo: without a
 * path, until the first link arrives, or if it cannot be made. While a new
 * photo's link is on its way, the previous photo stays.
 */
export function useAvatarUrl(path: string | null) {
  const [signed, setSigned] = useState<string | null>(null)
  const [renewals, setRenewals] = useState(0)

  useEffect(() => {
    if (!path) return

    let isStale = false
    let timer: ReturnType<typeof setTimeout> | undefined

    getAvatarUrl(path).then(
      (url) => {
        if (isStale) return
        setSigned(url)
        timer = setTimeout(() => setRenewals((count) => count + 1), RENEW_MS)
      },
      () => {
        if (!isStale) setSigned(null)
      },
    )

    return () => {
      isStale = true
      clearTimeout(timer)
    }
  }, [path, renewals])

  return path ? signed : null
}
