import { ArrowUpDown, Search, SlidersHorizontal } from 'lucide-react'
import { useId, useSyncExternalStore, type ReactNode, type Ref } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { LoadState } from '../hooks/useLoad.ts'
import { SORT_OPTIONS, type ProductFilters, type ProductSort } from '../lib/productFilters.ts'
import type { Brand, Category } from '../types/product.ts'
import LoadError from './LoadError.tsx'

// The long placeholder does not fit in the search field of a phone.
const WIDE_QUERY = '(min-width: 40rem)'

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const useIsWide = () => useSyncExternalStore(subscribeToWidth, () => window.matchMedia(WIDE_QUERY).matches)

type Options = LoadState<{ brands: Brand[]; categories: Category[] }>

interface SelectProps {
  filters: ProductFilters
  set: (changes: Partial<ProductFilters>) => void
  /** Keeps the ids apart: the wide and the narrow controls can both exist. */
  idPrefix: string
  /** Shows the label; otherwise only screen readers read it. */
  showLabel?: boolean
}

function BrandCategorySelects({
  filters,
  set,
  idPrefix,
  options,
  showLabel = false,
}: SelectProps & { options: Options }) {
  const brands = options.status === 'ready' ? options.data.brands : []
  const categories = options.status === 'ready' ? options.data.categories : []
  // They wait for their options.
  const isLoading = options.status === 'loading'
  const labelClass = showLabel ? undefined : 'sr-only'

  return (
    <>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-brand`} className={labelClass}>
          Marca
        </Label>
        <NativeSelect
          id={`${idPrefix}-brand`}
          className="w-full"
          value={filters.brandId}
          disabled={isLoading}
          onChange={(event) => set({ brandId: event.target.value })}
        >
          <NativeSelectOption value="">{showLabel ? 'Todas' : 'Todas las marcas'}</NativeSelectOption>
          {brands.map((brand) => (
            <NativeSelectOption key={brand.id} value={brand.id}>
              {brand.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-category`} className={labelClass}>
          Categoría
        </Label>
        <NativeSelect
          id={`${idPrefix}-category`}
          className="w-full"
          value={filters.categoryId}
          disabled={isLoading}
          onChange={(event) => set({ categoryId: event.target.value })}
        >
          <NativeSelectOption value="">
            {showLabel ? 'Todas' : 'Todas las categorías'}
          </NativeSelectOption>
          {categories.map((category) => (
            <NativeSelectOption key={category.id} value={category.id}>
              {category.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </>
  )
}

function SortSelect({ filters, set, idPrefix, showLabel = false }: SelectProps) {
  return (
    <div className={showLabel ? 'flex min-w-0 flex-col gap-1.5' : 'flex min-w-0 items-center gap-2'}>
      <Label htmlFor={`${idPrefix}-sort`} className="shrink-0">
        Ordenar
      </Label>
      <NativeSelect
        id={`${idPrefix}-sort`}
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
  )
}

/** A narrow-screen button that opens some of the controls in a panel. */
function PanelButton({
  label,
  icon: Icon,
  isSet,
  children,
}: {
  label: string
  icon: typeof Search
  /** Marks the button when a value inside is not the default. */
  isSet: boolean
  children: ReactNode
}) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className="h-auto min-h-11 w-full min-w-0 gap-1.5 px-2.5 py-1.5 text-sm leading-tight whitespace-normal"
          />
        }
        aria-label={isSet ? `${label} (con filtro)` : label}
      >
        <Icon aria-hidden="true" />
        <span>{label}</span>
        {isSet && (
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
        )}
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} aria-label={label} className="w-[min(20rem,calc(100vw-2rem))] gap-3">
        {children}
      </PopoverContent>
    </Popover>
  )
}

interface ProductFiltersBarProps {
  filters: ProductFilters
  onChange: (filters: ProductFilters) => void
  options: Options
  onRetryOptions: () => void
  searchRef?: Ref<HTMLInputElement>
}

/**
 * Search, brand, category and order of the product list, at the top of its
 * card. In a narrow card, brand and category, and the order, open in panels.
 */
function ProductFiltersBar({
  filters,
  onChange,
  options,
  onRetryOptions,
  searchRef,
}: ProductFiltersBarProps) {
  const id = useId()
  const isWide = useIsWide()
  const set = (changes: Partial<ProductFilters>) => onChange({ ...filters, ...changes })
  const selectProps = { filters, set }

  return (
    <div
      role="search"
      aria-label="Buscar y filtrar productos"
      className="flex flex-col gap-3 border-b p-4"
    >
      {/* One row only when everything fits; otherwise the search goes above. */}
      <div className="flex flex-col gap-3 @5xl:flex-row @5xl:items-center">
        <div className="relative min-w-0 @5xl:grow">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={searchRef}
            type="search"
            aria-label="Buscar por nombre, marca o categoría"
            placeholder={isWide ? 'Buscar por nombre, marca o categoría' : 'Nombre, marca o categoría'}
            value={filters.query}
            onChange={(event) => set({ query: event.target.value })}
            className="pl-11"
          />
        </div>

        {/* Wide card: the selects side by side. */}
        <div className="hidden gap-3 @2xl:grid @2xl:grid-cols-[1fr_1fr_1.4fr] @5xl:grid-cols-[11rem_12rem_18rem]">
          <BrandCategorySelects {...selectProps} idPrefix={`${id}-wide`} options={options} />
          <SortSelect {...selectProps} idPrefix={`${id}-wide`} />
        </div>

        {/* Narrow card: two buttons that open the controls. */}
        <div className="grid grid-cols-2 gap-3 @2xl:hidden">
          <PanelButton
            label="Marca y categoría"
            icon={SlidersHorizontal}
            isSet={filters.brandId !== '' || filters.categoryId !== ''}
          >
            <BrandCategorySelects {...selectProps} idPrefix={`${id}-narrow`} options={options} showLabel />
          </PanelButton>
          <PanelButton label="Ordenar" icon={ArrowUpDown} isSet={false}>
            <SortSelect {...selectProps} idPrefix={`${id}-narrow`} showLabel />
          </PanelButton>
        </div>
      </div>

      {options.status === 'error' && (
        <LoadError message="No se pudieron cargar las marcas y categorías." onRetry={onRetryOptions} />
      )}
    </div>
  )
}

export default ProductFiltersBar
