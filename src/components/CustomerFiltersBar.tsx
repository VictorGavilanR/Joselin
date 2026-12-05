import { Check, Search } from 'lucide-react'
import { useId, type Ref } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { cn } from '@/lib/utils'
import { useIsWide } from '../hooks/useIsWide.ts'
import {
  CUSTOMER_SORT_OPTIONS,
  type CustomerFilters,
  type CustomerSort,
} from '../lib/customerFilters.ts'

interface CustomerFiltersBarProps {
  filters: CustomerFilters
  onChange: (filters: CustomerFilters) => void
  searchRef?: Ref<HTMLInputElement>
  /** Customers who owe something; `null` while the balances are not loaded. */
  debtCount: number | null
}

/**
 * Search, "Con deuda" and order of the customer list, at the top of its card.
 * With a single select there is no panel: in a narrow card they go under the
 * search.
 */
function CustomerFiltersBar({ filters, onChange, searchRef, debtCount }: CustomerFiltersBarProps) {
  const id = useId()
  const isWide = useIsWide()

  return (
    <div
      role="search"
      aria-label="Buscar clientes"
      className="flex flex-col gap-3 border-b p-4 @2xl:flex-row @2xl:items-center"
    >
      <div className="relative min-w-0 @2xl:grow">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={searchRef}
          type="search"
          aria-label="Buscar por nombre, teléfono o dirección"
          placeholder={isWide ? 'Buscar por nombre, teléfono o dirección' : 'Nombre, teléfono o dirección'}
          value={filters.query}
          onChange={(event) => onChange({ ...filters, query: event.target.value })}
          className="pl-11"
        />
      </div>

      <button
        type="button"
        aria-pressed={filters.withDebt}
        onClick={() => onChange({ ...filters, withDebt: !filters.withDebt })}
        className={cn(
          'flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border bg-card px-4 text-sm font-medium whitespace-nowrap shadow-xs transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 @2xl:self-auto',
          'aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:hover:bg-primary-soft',
        )}
      >
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-warning" />
        Con deuda
        {debtCount !== null && <span className="font-bold tabular-nums">{debtCount}</span>}
        {filters.withDebt && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
      </button>

      <div className="flex min-w-0 items-center gap-2 @2xl:w-72 @2xl:shrink-0">
        <Label htmlFor={`${id}-sort`} className="shrink-0">
          Ordenar
        </Label>
        <NativeSelect
          id={`${id}-sort`}
          className="w-full"
          value={filters.sort}
          onChange={(event) => onChange({ ...filters, sort: event.target.value as CustomerSort })}
        >
          {CUSTOMER_SORT_OPTIONS.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </div>
  )
}

export default CustomerFiltersBar
