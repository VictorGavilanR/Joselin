import type { Ref } from 'react'
import { useOutletContext } from 'react-router'
import type { FormHandle } from '../lib/leaveGuard.ts'
import type { ProductFilters } from '../lib/productFilters.ts'
import type { ProductWithNames } from '../types/product.ts'
import type { useLoad } from './useLoad.ts'

/** What `AppLayout` shares with the pages. */
export interface LayoutData {
  /** Active products. */
  products: ReturnType<typeof useLoad<ProductWithNames[]>>
  /** Search and filters of the product list. */
  filters: ProductFilters
  setFilters: (filters: ProductFilters) => void
  /** Name search of the customer list. */
  customerQuery: string
  setCustomerQuery: (query: string) => void
  /** The open form (product, customer or sale), guarded on the way out. */
  formRef: Ref<FormHandle>
  /** Link to the profile photo; `null` shows the logo. */
  avatarUrl: string | null
}

export function useLayoutData() {
  return useOutletContext<LayoutData>()
}
