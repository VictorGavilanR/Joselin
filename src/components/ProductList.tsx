import { Archive, PackagePlus, Pencil, SearchX, Trash2 } from 'lucide-react'
import { Empty, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import type { LoadState } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { hasFilters, matchesFilters, type ProductFilters } from '../lib/productFilters.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import LoadError from './LoadError.tsx'
import ProductTable from './ProductTable.tsx'
import RowAction from './RowAction.tsx'
import { LoadingStatus } from './Spinner.tsx'

export function EmptyList({ icon: Icon, children }: { icon: typeof SearchX; children: string }) {
  return (
    <Empty className="flex-none animate-in border border-secondary bg-card py-12 duration-300 ease-out fade-in-0">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-14 rounded-full text-primary">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <p className="text-base font-medium">{children}</p>
      </EmptyHeader>
    </Empty>
  )
}

interface ProductListProps {
  products: LoadState<ProductWithNames[]>
  filters: ProductFilters
  onRetry: () => void
  onDeactivate: (product: ProductWithNames) => void
  onDelete: (product: ProductWithNames) => void
}

function ProductList({ products, filters, onRetry, onDeactivate, onDelete }: ProductListProps) {
  const isOnline = useOnlineStatus()

  if (products.status === 'loading') {
    return (
      <LoadingStatus label="Cargando productos…">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-24 rounded-xl" />
        ))}
      </LoadingStatus>
    )
  }

  if (products.status === 'error') {
    return <LoadError message="No se pudieron cargar los productos." onRetry={onRetry} />
  }

  if (products.data.length === 0) {
    return <EmptyList icon={PackagePlus}>Todavía no hay productos. Agrega el primero.</EmptyList>
  }

  const matches = products.data.filter((product) => matchesFilters(product, filters))

  if (matches.length === 0) {
    return (
      <div role="status">
        <EmptyList icon={SearchX}>
          {filters.query.trim() && hasFilters({ ...filters, query: '' })
            ? 'No hay productos con ese nombre y esos filtros.'
            : filters.query.trim()
              ? 'No hay productos con ese nombre.'
              : 'No hay productos con esos filtros.'}
        </EmptyList>
      </div>
    )
  }

  return (
    <ProductTable
      products={matches}
      renderActions={(product) => (
        <>
          <RowAction
            label="Editar"
            ariaLabel={`Editar ${product.name}`}
            icon={Pencil}
            to={paths.product(product.id)}
            linkState={FROM_LIST}
          />
          <RowAction
            label="Desactivar"
            ariaLabel={`Desactivar ${product.name}`}
            icon={Archive}
            onClick={() => onDeactivate(product)}
          />
          <RowAction
            label="Eliminar"
            ariaLabel={`Eliminar ${product.name}`}
            icon={Trash2}
            isDestructive
            disabled={!isOnline}
            onClick={() => onDelete(product)}
          />
        </>
      )}
    />
  )
}

export default ProductList
