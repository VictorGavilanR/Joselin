import { useLocation, useNavigate } from 'react-router'
import { FROM_LIST } from '../lib/routes.ts'

/** Closes a form: back to the list it came from, or to `listPath` in its place. */
export function useCloseForm(listPath: string) {
  const navigate = useNavigate()
  const { state } = useLocation()

  return () => {
    if (state?.fromList === FROM_LIST.fromList) navigate(-1)
    else navigate(listPath, { replace: true })
  }
}
