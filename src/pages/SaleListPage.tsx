import { FilterX, Receipt, Search, SearchX, ShoppingBag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import EmptyList from '../components/EmptyList.tsx'
import SaleTable from '../components/SaleTable.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { remainingBySale } from '../lib/customerAccount.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import {
  matchesSaleFilters,
  NO_SALE_FILTERS,
  PERIOD_OPTIONS,
  type SaleFilters,
  type SalePeriod,
} from '../lib/saleFilters.ts'
import { listPaymentsForAllocation } from '../services/payments.ts'
import { listSales } from '../services/sales.ts'

// Payments come along to show what each sale still owes.
async function loadSales() {
  const [sales, payments] = await Promise.all([listSales(), listPaymentsForAllocation()])
  return { sales, payments }
}

function SaleListPage() {
  const { state, retry } = useLoad(loadSales)
  const [filters, setFilters] = useState<SaleFilters>(NO_SALE_FILTERS)
  const set = (changes: Partial<SaleFilters>) => setFilters({ ...filters, ...changes })
  const hasFilters = filters.query.trim() !== '' || filters.period !== 'all'

  const sales = state.status === 'ready' ? state.data.sales : []
  // Every sale and payment, before filtering: a customer's payments cover her
  // sales oldest first, including those the filters hide.
  const remaining = useMemo(
    () =>
      state.status === 'ready'
        ? remainingBySale(state.data.sales, state.data.payments)
        : new Map<string, number>(),
    [state],
  )
  const matches = sales.filter((sale) => matchesSaleFilters(sale, filters))
  const matchesTotal = matches.reduce((sum, sale) => sum + sale.total, 0)

  return (
    <>
      <PageHeader title="Ventas">
        <Link to={paths.newSale} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
          <ShoppingBag aria-hidden="true" />
          Nueva venta
        </Link>
      </PageHeader>

      <OfflineNotice />

      <div role="search" aria-label="Buscar y filtrar ventas" className="flex flex-col gap-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Buscar por cliente o producto"
            placeholder="Buscar por cliente o producto"
            value={filters.query}
            onChange={(event) => set({ query: event.target.value })}
            className="pl-11"
          />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[16rem_auto] sm:justify-start">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="filter-period">Período</Label>
            <NativeSelect
              id="filter-period"
              className="w-full"
              value={filters.period}
              onChange={(event) => set({ period: event.target.value as SalePeriod })}
            >
              {PERIOD_OPTIONS.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          <Button
            variant="outline"
            size="lg"
            onClick={() => setFilters(NO_SALE_FILTERS)}
            disabled={!hasFilters}
            aria-label="Limpiar búsqueda y período"
            className="px-4"
          >
            <FilterX aria-hidden="true" />
            Limpiar
          </Button>
        </div>
      </div>

      {state.status === 'loading' && (
        <LoadingStatus label="Cargando ventas…">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-28 rounded-xl" />
          ))}
        </LoadingStatus>
      )}

      {state.status === 'error' && (
        <LoadError message="No se pudieron cargar las ventas." onRetry={retry} />
      )}

      {state.status === 'ready' && sales.length === 0 && (
        <EmptyList icon={Receipt}>Todavía no hay ventas. Registra la primera.</EmptyList>
      )}

      {sales.length > 0 && matches.length === 0 && (
        <div role="status">
          <EmptyList icon={SearchX}>No hay ventas con esa búsqueda en ese período.</EmptyList>
        </div>
      )}

      {matches.length > 0 && (
        <div className="flex flex-col gap-3">
          <p role="status" className="text-sm text-muted-foreground">
            {matches.length === 1 ? '1 venta' : `${matches.length} ventas`} por{' '}
            <span className="font-semibold text-foreground tabular-nums">
              {formatCLP(matchesTotal)}
            </span>
          </p>
          <SaleTable sales={matches} remaining={remaining} />
        </div>
      )}
    </>
  )
}

export default SaleListPage
