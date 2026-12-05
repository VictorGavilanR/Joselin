import type { Ref } from 'react'
import { useOutletContext } from 'react-router'
import type { FormHandle } from '../lib/leaveGuard.ts'
import type { Customer } from '../types/customer.ts'
import type { ProductWithNames } from '../types/product.ts'
import type { useLoad } from './useLoad.ts'

/** What `AppLayout` shares with the pages. */
export interface LayoutData {
  /** Active products. */
  products: ReturnType<typeof useLoad<ProductWithNames[]>>
  /**
   * Query string (`?q=…`, or empty) of the product list as last shown, so a
   * form can return to the same search and filters.
   */
  productListSearch: string
  /** Active customers. */
  customers: ReturnType<typeof useLoad<Customer[]>>
  /** Like `productListSearch`, for the customer list (`?q=…&orden=…`). */
  customerListSearch: string
  /** The open form (product, customer or sale), guarded on the way out. */
  formRef: Ref<FormHandle>
  /** Link to the profile photo; `null` shows the logo. */
  avatarUrl: string | null
}

export function useLayoutData() {
  return useOutletContext<LayoutData>()
}
