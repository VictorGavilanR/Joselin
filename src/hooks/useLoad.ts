import { useEffect, useState } from 'react'

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T }

/** Runs `load` on mount and on `retry`. `load` must be a stable function. */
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

  function retry() {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  return { state, retry }
}
