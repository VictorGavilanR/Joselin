import { FilterX, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import type { LoadState } from '../hooks/useLoad.ts'
import {
  hasFilters,
  NO_FILTERS,
  STATUS_OPTIONS,
  type ProductFilters,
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

/** Name search and filters above the product list. They all combine. */
function ProductFiltersBar({ filters, onChange, options, onRetryOptions }: ProductFiltersBarProps) {
  const set = (changes: Partial<ProductFilters>) => onChange({ ...filters, ...changes })
  const brands = options.status === 'ready' ? options.data.brands : []
  const categories = options.status === 'ready' ? options.data.categories : []
  // Brand and category wait for their options.
  const isLoadingOptions = options.status === 'loading'

  return (
    <div role="search" aria-label="Buscar y filtrar productos" className="flex flex-col gap-3">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Buscar producto por nombre"
          placeholder="Buscar producto por nombre"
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
          <Label htmlFor="filter-status">Estado</Label>
          <NativeSelect
            id="filter-status"
            className="w-full"
            value={filters.status}
            onChange={(event) => set({ status: event.target.value as StatusFilter | '' })}
          >
            <NativeSelectOption value="">Todos</NativeSelectOption>
            {STATUS_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>

        <Button
          variant="outline"
          size="lg"
          onClick={() => onChange(NO_FILTERS)}
          disabled={!hasFilters(filters)}
          aria-label="Limpiar búsqueda y filtros"
          className="px-4"
        >
          <FilterX aria-hidden="true" />
          Limpiar
        </Button>
      </div>

      {options.status === 'error' && (
        <LoadError message="No se pudieron cargar las marcas y categorías." onRetry={onRetryOptions} />
      )}
    </div>
  )
}

export default ProductFiltersBar
