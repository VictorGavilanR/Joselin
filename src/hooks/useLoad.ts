import { useEffect, useState } from 'react'

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T }

/**
 * Runs `load` on mount, on `retry` and on `refresh`, which keeps the current
 * data on screen meanwhile. `load` must be a stable function.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isStale = false

    load().then(
      (data) => {
        if (!isStale) setState({ status: 'ready', data })
      },
      () => {
        if (!isStale) setState({ status: 'error' })
      },
    )

    return () => {
      isStale = true
    }
  }, [load, attempt])

  function refresh() {
    setAttempt((current) => current + 1)
  }

  function retry() {
    setState({ status: 'loading' })
    refresh()
  }

  return { state, retry, refresh }
}
