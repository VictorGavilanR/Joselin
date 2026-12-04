import { Archive, ChevronDown, FilterX, PackagePlus, Pencil, SearchX, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { LoadState } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import {
  hasFilters,
  matchesFilters,
  sortProducts,
  type ProductFilters,
} from '../lib/productFilters.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import LoadError from './LoadError.tsx'
import ProductTable from './ProductTable.tsx'
import RowAction from './RowAction.tsx'
import RowActionsMenu from './RowActionsMenu.tsx'
import { LoadingStatus } from './Spinner.tsx'

/** Rows shown at first, and added by each "Mostrar más". */
const PAGE_SIZE = 50

export function EmptyList({
  icon: Icon,
  children,
  className,
}: {
  icon: typeof SearchX
  children: string
  className?: string
}) {
  return (
    <Empty
      className={cn(
        'flex-none animate-in border border-secondary bg-card py-12 duration-300 ease-out fade-in-0',
        className,
      )}
    >
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-14 rounded-full text-primary">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <p className="text-base font-medium">{children}</p>
      </EmptyHeader>
    </Empty>
  )
}

const productCount = (count: number) => (count === 1 ? '1 producto' : `${count} productos`)

function noMatchesText(filters: ProductFilters) {
  const hasQuery = filters.query.trim() !== ''
  if (hasQuery && hasFilters({ ...filters, query: '' })) {
    return 'No hay productos con esa búsqueda y esos filtros.'
  }
  return hasQuery ? 'No hay productos con esa búsqueda.' : 'No hay productos con esos filtros.'
}

interface ProductListProps {
  products: LoadState<ProductWithNames[]>
  filters: ProductFilters
  onRetry: () => void
  /** Clears the search and the filters, keeping the order. */
  onClearFilters: () => void
  onDeactivate: (product: ProductWithNames) => void
  onDelete: (product: ProductWithNames) => void
}

// Inside the list's card, which already draws the frame.
const IN_CARD = 'rounded-none border-0 bg-transparent'

function ProductList({
  products,
  filters,
  onRetry,
  onClearFilters,
  onDeactivate,
  onDelete,
}: ProductListProps) {
  const isOnline = useOnlineStatus()
  // Back to the first page when the search, a filter or the order changes.
  const filtersKey = JSON.stringify(filters)
  const [page, setPage] = useState({ filtersKey, limit: PAGE_SIZE })
  if (page.filtersKey !== filtersKey) setPage({ filtersKey, limit: PAGE_SIZE })
  // Index of the first row added by "Mostrar más", to focus it once shown.
  const rowToFocus = useRef<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (rowToFocus.current === null) return
    listRef.current?.querySelector<HTMLElement>(`[data-row="${rowToFocus.current}"]`)?.focus()
    rowToFocus.current = null
  }, [page.limit])

  if (products.status === 'loading') {
    return (
      <div className="p-4">
        <LoadingStatus label="Cargando productos…">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-20 rounded-lg" />
          ))}
        </LoadingStatus>
      </div>
    )
  }

  if (products.status === 'error') {
    return (
      <div className="p-4">
        <LoadError message="No se pudieron cargar los productos." onRetry={onRetry} />
      </div>
    )
  }

  if (products.data.length === 0) {
    return (
      <EmptyList icon={PackagePlus} className={IN_CARD}>
        Todavía no hay productos. Agrega el primero.
      </EmptyList>
    )
  }

  const total = products.data.length
  const matches = sortProducts(
    products.data.filter((product) => matchesFilters(product, filters)),
    filters.sort,
  )
  const shown = matches.slice(0, page.limit)
  const remaining = matches.length - shown.length

  function showMore() {
    rowToFocus.current = page.limit
    setPage({ filtersKey, limit: page.limit + PAGE_SIZE })
  }

  const isFiltered = hasFilters(filters)

  return (
    <div ref={listRef}>
      <div className="flex min-h-14 items-center justify-between gap-2 border-b px-4 py-1.5">
        {/* Always rendered, so screen readers hear each change of the count. */}
        <p aria-live="polite" className="font-semibold">
          {isFiltered ? `${matches.length} de ${productCount(total)}` : productCount(total)}
        </p>
        {isFiltered && (
          <Button variant="ghost" onClick={onClearFilters} className="-mr-2 gap-1.5 px-2 text-primary">
            <FilterX aria-hidden="true" />
            Quitar filtros
          </Button>
        )}
      </div>

      {matches.length === 0 ? (
        <div role="status">
          <EmptyList icon={SearchX} className={IN_CARD}>
            {noMatchesText(filters)}
          </EmptyList>
        </div>
      ) : (
        <ProductTable
          products={shown}
          renderActions={(product) => (
            <>
              <RowAction
                label="Editar"
                ariaLabel={`Editar ${product.name}`}
                icon={Pencil}
                to={paths.product(product.id)}
                linkState={FROM_LIST}
                alwaysShowLabel
                className="flex-1 @4xl:flex-none"
              />
              <RowActionsMenu
                itemName={product.name}
                isOffline={!isOnline}
                actions={[
                  {
                    label: 'Desactivar',
                    icon: Archive,
                    disabled: !isOnline,
                    onSelect: () => onDeactivate(product),
                  },
                  {
                    label: 'Eliminar',
                    icon: Trash2,
                    isDestructive: true,
                    disabled: !isOnline,
                    onSelect: () => onDelete(product),
                  },
                ]}
              />
            </>
          )}
        />
      )}

      {remaining > 0 && (
        <div className="flex justify-center border-t p-4">
          <Button variant="outline" size="lg" onClick={showMore}>
            <ChevronDown aria-hidden="true" />
            Mostrar más (quedan {remaining})
          </Button>
        </div>
      )}
    </div>
  )
}

export default ProductList
