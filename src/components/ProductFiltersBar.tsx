import { Check, FilterX, Search } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import type { LoadState } from '../hooks/useLoad.ts'
import {
  hasFilters,
  NO_FILTERS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  type ProductFilters,
  type ProductSort,
  type StatusFilter,
} from '../lib/productFilters.ts'
import type { Brand, Category } from '../types/product.ts'
import LoadError from './LoadError.tsx'

interface ProductFiltersBarProps {
  filters: ProductFilters
  onChange: (filters: ProductFilters) => void
  options: LoadState<{ brands: Brand[]; categories: Category[] }>
  onRetryOptions: () => void
}

/** Search, filters and order above the product list. The filters all combine. */
function ProductFiltersBar({ filters, onChange, options, onRetryOptions }: ProductFiltersBarProps) {
  const statusLabelId = useId()
  const set = (changes: Partial<ProductFilters>) => onChange({ ...filters, ...changes })
  const brands = options.status === 'ready' ? options.data.brands : []
  const categories = options.status === 'ready' ? options.data.categories : []
  // Brand and category wait for their options.
  const isLoadingOptions = options.status === 'loading'

  function toggleStatus(status: StatusFilter) {
    set({
      status: filters.status.includes(status)
        ? filters.status.filter((value) => value !== status)
        : [...filters.status, status],
    })
  }

  return (
    <div role="search" aria-label="Buscar y filtrar productos" className="flex flex-col gap-3">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Buscar por nombre, marca o categoría"
          placeholder="Nombre, marca o categoría"
          value={filters.query}
          onChange={(event) => set({ query: event.target.value })}
          className="pl-11"
        />
      </div>

      <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="filter-brand">Marca</Label>
          <NativeSelect
            id="filter-brand"
            className="w-full"
            value={filters.brandId}
            disabled={isLoadingOptions}
            onChange={(event) => set({ brandId: event.target.value })}
          >
            <NativeSelectOption value="">Todas</NativeSelectOption>
            {brands.map((brand) => (
              <NativeSelectOption key={brand.id} value={brand.id}>
                {brand.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="filter-category">Categoría</Label>
          <NativeSelect
            id="filter-category"
            className="w-full"
            value={filters.categoryId}
            disabled={isLoadingOptions}
            onChange={(event) => set({ categoryId: event.target.value })}
          >
            <NativeSelectOption value="">Todas</NativeSelectOption>
            {categories.map((category) => (
              <NativeSelectOption key={category.id} value={category.id}>
                {category.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="filter-sort">Ordenar por</Label>
          <NativeSelect
            id="filter-sort"
            className="w-full"
            value={filters.sort}
            onChange={(event) => set({ sort: event.target.value as ProductSort })}
          >
            {SORT_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <Button
          variant="outline"
          size="lg"
          // Keeps the order: it does not hide anything.
          onClick={() => onChange({ ...NO_FILTERS, sort: filters.sort })}
          disabled={!hasFilters(filters)}
          aria-label="Limpiar búsqueda y filtros"
          className="px-4"
        >
          <FilterX aria-hidden="true" />
          Limpiar
        </Button>
      </div>

      <div role="group" aria-labelledby={statusLabelId} className="flex flex-col gap-1.5">
        <p id={statusLabelId} className="text-sm font-medium">
          Estado <span className="font-normal text-muted-foreground">(puedes marcar varios)</span>
        </p>
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {STATUS_OPTIONS.map((option) => {
            const isPressed = filters.status.includes(option.value)
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isPressed}
                onClick={() => toggleStatus(option.value)}
                className="flex min-h-11 grow items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-secondary dark:aria-pressed:bg-accent"
              >
                {isPressed && <Check aria-hidden="true" className="size-4" />}
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      {options.status === 'error' && (
        <LoadError message="No se pudieron cargar las marcas y categorías." onRetry={onRetryOptions} />
      )}
    </div>
  )
}

export default ProductFiltersBar
