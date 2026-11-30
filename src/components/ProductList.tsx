import { Archive, PackagePlus, Pencil, SearchX } from 'lucide-react'
import { Link } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { LoadState } from '../hooks/useLoad.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { matchesSearch } from '../lib/search.ts'
import type { ProductWithNames } from '../types/product.ts'
import LoadError from './LoadError.tsx'
import ProductTable from './ProductTable.tsx'

function EmptyList({ icon: Icon, children }: { icon: typeof SearchX; children: string }) {
  return (
    <Empty className="flex-none border border-secondary bg-card py-12">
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
  /** Filters by name. */
  query: string
  onRetry: () => void
  onDeactivate: (product: ProductWithNames) => void
}

function ProductList({ products, query, onRetry, onDeactivate }: ProductListProps) {
  if (products.status === 'loading') {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Cargando productos…</span>
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-24 rounded-xl" />
        ))}
      </div>
    )
  }

  if (products.status === 'error') {
    return <LoadError message="No se pudieron cargar los productos." onRetry={onRetry} />
  }

  if (products.data.length === 0) {
    return <EmptyList icon={PackagePlus}>Todavía no hay productos. Agrega el primero.</EmptyList>
  }

  const matches = products.data.filter((product) => matchesSearch(product.name, query))

  if (matches.length === 0) {
    return (
      <div role="status">
        <EmptyList icon={SearchX}>No hay productos con ese nombre.</EmptyList>
      </div>
    )
  }

  return (
    <ProductTable
      products={matches}
      renderActions={(product) => (
        <>
          <Link
            to={paths.product(product.id)}
            state={FROM_LIST}
            aria-label={`Editar ${product.name}`}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <Pencil aria-hidden="true" />
            Editar
          </Link>
          <Button
            variant="outline"
            aria-label={`Desactivar ${product.name}`}
            onClick={() => onDeactivate(product)}
          >
            <Archive aria-hidden="true" />
            Desactivar
          </Button>
        </>
      )}
    />
  )
}

export default ProductList
