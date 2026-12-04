import type { ProductWithNames } from '../types/product.ts'
import { expiryDates, firstExpiry, isLowStock } from './productStatus.ts'
import { matchesSearch } from './search.ts'

// Values are the words used in the address (`?estado=vencido,stock-bajo`).
// They are the states that need attention; the old `con-stock` has no control
// any more, so it is ignored like any unknown value.
export const STATUS_OPTIONS = [
  { value: 'sin-stock', label: 'Sin stock' },
  { value: 'stock-bajo', label: 'Stock bajo' },
  { value: 'por-vencer', label: 'Por vencer' },
  { value: 'vencido', label: 'Vencidos' },
] as const

export type StatusFilter = (typeof STATUS_OPTIONS)[number]['value']

export const SORT_OPTIONS = [
  { value: 'nombre', label: 'Nombre (A–Z)' },
  { value: 'precio-menor', label: 'Precio: menor a mayor' },
  { value: 'precio-mayor', label: 'Precio: mayor a menor' },
  { value: 'cantidad-menor', label: 'Cantidad: menor a mayor' },
  { value: 'vencimiento', label: 'Vencimiento más próximo' },
] as const

export type ProductSort = (typeof SORT_OPTIONS)[number]['value']

const DEFAULT_SORT: ProductSort = 'nombre'

/** Search, filters and order of the product list. Empty means "all". */
export interface ProductFilters {
  /** Part of the name, brand or category; ignores case and accents. */
  query: string
  brandId: string
  categoryId: string
  /** A product matches if it has any of them. */
  status: StatusFilter[]
  sort: ProductSort
}

export const NO_FILTERS: ProductFilters = {
  query: '',
  brandId: '',
  categoryId: '',
  status: [],
  sort: DEFAULT_SORT,
}

/** The order is not a filter: it never hides a product. */
export function hasFilters(filters: ProductFilters) {
  return (
    filters.query.trim() !== '' ||
    filters.brandId !== '' ||
    filters.categoryId !== '' ||
    filters.status.length > 0
  )
}

function matchesStatus(product: ProductWithNames, status: StatusFilter) {
  switch (status) {
    case 'sin-stock':
      return product.stock_quantity === 0
    case 'stock-bajo':
      return isLowStock(product)
    case 'por-vencer':
      return firstExpiry(product, 'soon') !== undefined
    case 'vencido':
      return firstExpiry(product, 'expired') !== undefined
  }
}

/** How many products have each status; a product can count in several. */
export function countByStatus(products: ProductWithNames[]) {
  const counts = Object.fromEntries(STATUS_OPTIONS.map((option) => [option.value, 0])) as Record<
    StatusFilter,
    number
  >
  for (const product of products) {
    for (const { value } of STATUS_OPTIONS) {
      if (matchesStatus(product, value)) counts[value] += 1
    }
  }
  return counts
}

/** Has any of the statuses: without stock, low stock, expiring or expired. */
export const needsAttention = (product: ProductWithNames) =>
  STATUS_OPTIONS.some((option) => matchesStatus(product, option.value))

function matchesQuery(product: ProductWithNames, query: string) {
  return [product.name, product.brand.name, product.category?.name ?? ''].some((text) =>
    matchesSearch(text, query),
  )
}

/** Every filter that is set has to match; within the status, any of them. */
export function matchesFilters(product: ProductWithNames, filters: ProductFilters) {
  return (
    matchesQuery(product, filters.query) &&
    (!filters.brandId || product.brand_id === filters.brandId) &&
    (!filters.categoryId || product.category_id === filters.categoryId) &&
    (filters.status.length === 0 ||
      filters.status.some((status) => matchesStatus(product, status)))
  )
}

const byName = (a: ProductWithNames, b: ProductWithNames) => a.name.localeCompare(b.name, 'es')

const comparators: Record<ProductSort, (a: ProductWithNames, b: ProductWithNames) => number> = {
  nombre: byName,
  'precio-menor': (a, b) => a.sale_price - b.sale_price || byName(a, b),
  'precio-mayor': (a, b) => b.sale_price - a.sale_price || byName(a, b),
  'cantidad-menor': (a, b) => a.stock_quantity - b.stock_quantity || byName(a, b),
  // Products without a date go last.
  vencimiento: (a, b) => {
    const dateA = expiryDates(a).at(0)
    const dateB = expiryDates(b).at(0)
    if (dateA === dateB) return byName(a, b)
    if (!dateA) return 1
    if (!dateB) return -1
    return dateA < dateB ? -1 : 1
  },
}

/** A sorted copy; ties go by name. */
export function sortProducts(products: ProductWithNames[], sort: ProductSort) {
  return products.toSorted(comparators[sort])
}

// Names of the address parameters.
const PARAMS = {
  query: 'q',
  brandId: 'marca',
  categoryId: 'categoria',
  status: 'estado',
  sort: 'orden',
} as const

const isSort = (value: string | null): value is ProductSort =>
  SORT_OPTIONS.some((option) => option.value === value)

/** Known statuses in the order of the options, without repeats. */
const inOptionOrder = (values: readonly string[]) =>
  STATUS_OPTIONS.map((option) => option.value).filter((value) => values.includes(value))

/** Reads the filters from the address; unknown values are ignored. */
export function filtersFromParams(params: URLSearchParams): ProductFilters {
  const sort = params.get(PARAMS.sort)

  return {
    query: params.get(PARAMS.query) ?? '',
    brandId: params.get(PARAMS.brandId) ?? '',
    categoryId: params.get(PARAMS.categoryId) ?? '',
    status: inOptionOrder((params.get(PARAMS.status) ?? '').split(',')),
    sort: isSort(sort) ? sort : DEFAULT_SORT,
  }
}

/**
 * Query string (`?…`, or empty) with only what differs from "all", so a clean
 * list has a clean address.
 */
export function filtersToSearch(filters: ProductFilters) {
  const params = new URLSearchParams()
  if (filters.query) params.set(PARAMS.query, filters.query)
  if (filters.brandId) params.set(PARAMS.brandId, filters.brandId)
  if (filters.categoryId) params.set(PARAMS.categoryId, filters.categoryId)
  // The same filters always give the same address.
  const status = inOptionOrder(filters.status)
  if (status.length > 0) params.set(PARAMS.status, status.join(','))
  if (filters.sort !== DEFAULT_SORT) params.set(PARAMS.sort, filters.sort)
  // Commas need no escaping in a query string, and read better.
  const search = params.toString().replaceAll('%2C', ',')
  return search ? `?${search}` : ''
}
