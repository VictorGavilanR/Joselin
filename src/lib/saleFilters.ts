import type { SaleWithDetails } from '../types/sale.ts'
import { matchesSearch } from './search.ts'

export type SalePeriod = 'today' | 'week' | 'month' | 'all'

export const PERIOD_OPTIONS: { value: SalePeriod; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Esta semana' },
  { value: 'month', label: 'Este mes' },
  { value: 'all', label: 'Todo' },
]

export interface SaleFilters {
  /** Customer or product name. */
  query: string
  period: SalePeriod
}

export const NO_SALE_FILTERS: SaleFilters = { query: '', period: 'all' }

/** Start of the period in the device's local time; weeks start on Monday. */
export function periodStart(period: SalePeriod, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (period === 'today') return today
  if (period === 'week') {
    const daysSinceMonday = (today.getDay() + 6) % 7
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysSinceMonday)
  }
  if (period === 'month') return new Date(today.getFullYear(), today.getMonth(), 1)
  return null
}

export function matchesSaleFilters(sale: SaleWithDetails, filters: SaleFilters, now = new Date()) {
  const start = periodStart(filters.period, now)
  if (start && new Date(sale.sold_at) < start) return false

  if (!filters.query.trim()) return true
  const names = [sale.customer?.name ?? '', ...sale.items.map((item) => item.product.name)]
  return names.some((name) => matchesSearch(name, filters.query))
}
