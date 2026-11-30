import { useEffect } from 'react'

const APP_NAME = 'Joselin'

/** Names the browser tab after the current page, e.g. "Inicio · Joselin". */
export function useDocumentTitle(page: string | undefined) {
  useEffect(() => {
    document.title = page ? `${page} · ${APP_NAME}` : APP_NAME
  }, [page])
}
