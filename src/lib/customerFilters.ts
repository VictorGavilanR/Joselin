import type { Customer } from '../types/customer.ts'
import { matchesSearch } from './search.ts'
import { toQueryString } from './urlParams.ts'

// Values are the words used in the address (`?orden=recientes`).
export const CUSTOMER_SORT_OPTIONS = [
  { value: 'nombre', label: 'Nombre (A–Z)' },
  { value: 'recientes', label: 'Más recientes' },
] as const

export type CustomerSort = (typeof CUSTOMER_SORT_OPTIONS)[number]['value']

const DEFAULT_SORT: CustomerSort = 'nombre'

/** Search, filter and order of the customer list. An empty search means "all". */
export interface CustomerFilters {
  /** Part of the name, phone or address; ignores case and accents. */
  query: string
  /** Only customers who owe something ("Con deuda"). */
  withDebt: boolean
  sort: CustomerSort
}

export const NO_CUSTOMER_FILTERS: CustomerFilters = {
  query: '',
  withDebt: false,
  sort: DEFAULT_SORT,
}

/** The order is not a filter: it never hides a customer. */
export const hasCustomerFilters = (filters: CustomerFilters) =>
  filters.query.trim() !== '' || filters.withDebt

const digitsOf = (text: string) => text.replace(/\D/g, '')

/**
 * A query made only of digits (and spaces, `+` or `-`) also matches the phone
 * without its spaces: "+56912345678" finds "+569 12345678".
 */
function matchesPhone(phone: string | null, query: string) {
  if (!phone) return false
  if (matchesSearch(phone, query)) return true
  const digits = digitsOf(query)
  return digits !== '' && /^[\d\s+-]+$/.test(query.trim()) && digitsOf(phone).includes(digits)
}

export function matchesCustomer(customer: Customer, query: string) {
  return (
    matchesSearch(customer.name, query) ||
    matchesPhone(customer.phone, query) ||
    matchesSearch(customer.address ?? '', query)
  )
}

/** What each customer owes, by id; missing means nothing. */
export type CustomerBalances = Map<string, number>

/** Owes more than $0. */
export const hasDebt = (customer: Customer, balances: CustomerBalances) =>
  (balances.get(customer.id) ?? 0) > 0

const byName = (a: Customer, b: Customer) => a.name.localeCompare(b.name, 'es')

const comparators: Record<CustomerSort, (a: Customer, b: Customer) => number> = {
  nombre: byName,
  // ISO timestamps compare as text.
  recientes: (a, b) =>
    a.created_at === b.created_at ? byName(a, b) : a.created_at < b.created_at ? 1 : -1,
}

/** A sorted copy; ties go by name. */
export function sortCustomers(customers: Customer[], sort: CustomerSort) {
  return customers.toSorted(comparators[sort])
}

// Names of the address parameters.
const PARAMS = { query: 'q', status: 'estado', sort: 'orden' } as const
// Value of `estado` for "Con deuda".
const WITH_DEBT = 'deuda'

const isSort = (value: string | null): value is CustomerSort =>
  CUSTOMER_SORT_OPTIONS.some((option) => option.value === value)

/** Reads the search, filter and order from the address; unknown values are ignored. */
export function customerFiltersFromParams(params: URLSearchParams): CustomerFilters {
  const sort = params.get(PARAMS.sort)
  return {
    query: params.get(PARAMS.query) ?? '',
    withDebt: params.get(PARAMS.status) === WITH_DEBT,
    sort: isSort(sort) ? sort : DEFAULT_SORT,
  }
}

/** Query string (`?…`, or empty) with only what differs from the default. */
export function customerFiltersToSearch(filters: CustomerFilters) {
  return toQueryString({
    [PARAMS.query]: filters.query,
    [PARAMS.status]: filters.withDebt ? WITH_DEBT : '',
    [PARAMS.sort]: filters.sort === DEFAULT_SORT ? '' : filters.sort,
  })
}
