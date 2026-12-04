import { Archive, PackagePlus, Pencil, SearchX, Trash2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { LoadState } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { useShowMore } from '../hooks/useShowMore.ts'
import {
  hasFilters,
  matchesFilters,
  sortProducts,
  type ProductFilters,
} from '../lib/productFilters.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import EmptyList from './EmptyList.tsx'
import { IN_CARD } from './inCardTable.ts'
import { ListCountBar, ShowMoreButton } from './ListPaging.tsx'
import LoadError from './LoadError.tsx'
import ProductTable from './ProductTable.tsx'
import RowAction from './RowAction.tsx'
import RowActionsMenu from './RowActionsMenu.tsx'
import { LoadingStatus } from './Spinner.tsx'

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
  const { limit, showMore, listRef } = useShowMore(JSON.stringify(filters))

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
  const shown = matches.slice(0, limit)
  const isFiltered = hasFilters(filters)

  return (
    <div ref={listRef}>
      <ListCountBar
        count={isFiltered ? `${matches.length} de ${productCount(total)}` : productCount(total)}
        onClear={isFiltered ? onClearFilters : undefined}
      />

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

      <ShowMoreButton remaining={matches.length - shown.length} onClick={showMore} />
    </div>
  )
}

export default ProductList
