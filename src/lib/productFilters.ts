import type { ProductWithNames } from '../types/product.ts'
import { firstExpiry, isLowStock } from './productStatus.ts'
import { matchesSearch } from './search.ts'

export const STATUS_OPTIONS = [
  { value: 'in-stock', label: 'Con stock' },
  { value: 'out-of-stock', label: 'Sin stock' },
  { value: 'low-stock', label: 'Stock bajo' },
  { value: 'soon', label: 'Por vencer' },
  { value: 'expired', label: 'Vencido' },
] as const

export type StatusFilter = (typeof STATUS_OPTIONS)[number]['value']

/** Filters of the product list. Empty strings mean "all". */
export interface ProductFilters {
  /** Part of the name; ignores case and accents. */
  query: string
  brandId: string
  categoryId: string
  status: StatusFilter | ''
}

export const NO_FILTERS: ProductFilters = { query: '', brandId: '', categoryId: '', status: '' }

export function hasFilters(filters: ProductFilters) {
  return (
    filters.query.trim() !== '' ||
    filters.brandId !== '' ||
    filters.categoryId !== '' ||
    filters.status !== ''
  )
}

function matchesStatus(product: ProductWithNames, status: StatusFilter) {
  switch (status) {
    case 'in-stock':
      return product.stock_quantity > 0
    case 'out-of-stock':
      return product.stock_quantity === 0
    case 'low-stock':
      return isLowStock(product)
    case 'soon':
    case 'expired':
      return firstExpiry(product, status) !== undefined
  }
}

/** Every filter that is set has to match. */
export function matchesFilters(product: ProductWithNames, filters: ProductFilters) {
  return (
    matchesSearch(product.name, filters.query) &&
    (!filters.brandId || product.brand_id === filters.brandId) &&
    (!filters.categoryId || product.category_id === filters.categoryId) &&
    (!filters.status || matchesStatus(product, filters.status))
  )
}
