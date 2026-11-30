import type { Ref } from 'react'
import { useOutletContext } from 'react-router'
import type { ProductFormHandle } from '../pages/ProductFormPage.tsx'
import type { ProductWithNames } from '../types/product.ts'
import type { useLoad } from './useLoad.ts'

/** What `AppLayout` shares with the pages. */
export interface LayoutData {
  /** Active products. */
  products: ReturnType<typeof useLoad<ProductWithNames[]>>
  query: string
  setQuery: (query: string) => void
  formRef: Ref<ProductFormHandle>
  /** Link to the profile photo; `null` shows the logo. */
  avatarUrl: string | null
}

export function useLayoutData() {
  return useOutletContext<LayoutData>()
}
