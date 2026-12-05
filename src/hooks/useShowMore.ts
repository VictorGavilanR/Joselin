import { useEffect, useRef, useState } from 'react'

/** Rows shown at first, and added by each "Mostrar más". */
const PAGE_SIZE = 50

/**
 * How many rows a long list shows. Back to the first page when `resetKey`
 * (the search, filters and order) changes. "Mostrar más" moves the focus to
 * the first row it adds: the row inside `listRef` with that `data-row` index.
 */
export function useShowMore(resetKey: string) {
  const [page, setPage] = useState({ resetKey, limit: PAGE_SIZE })
  if (page.resetKey !== resetKey) setPage({ resetKey, limit: PAGE_SIZE })
  const rowToFocus = useRef<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (rowToFocus.current === null) return
    listRef.current?.querySelector<HTMLElement>(`[data-row="${rowToFocus.current}"]`)?.focus()
    rowToFocus.current = null
  }, [page.limit])

  const limit = page.resetKey === resetKey ? page.limit : PAGE_SIZE

  function showMore() {
    rowToFocus.current = limit
    setPage({ resetKey, limit: limit + PAGE_SIZE })
  }

  return { limit, showMore, listRef }
}
