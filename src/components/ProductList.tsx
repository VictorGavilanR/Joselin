import { PackagePlus, SearchX } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Empty, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import type { LoadState } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { nearestExpiry } from '../lib/date.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { matchesSearch } from '../lib/search.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'
import LoadError from './LoadError.tsx'

// Cards in a narrow container, aligned columns in a wide one.
const COLUMNS = '@2xl:grid-cols-[minmax(0,1fr)_16rem_7rem_6rem]'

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
}

function ProductList({ products, query, onRetry }: ProductListProps) {
  if (products.status === 'loading') {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Cargando productos…</span>
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-24 rounded-xl @2xl:h-18" />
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
    <div className="@container">
      <div className="@2xl:overflow-hidden @2xl:rounded-xl @2xl:border @2xl:bg-card @2xl:shadow-xs">
        <div
          aria-hidden="true"
          className={`hidden gap-4 border-b bg-muted px-5 py-3 text-sm font-semibold text-muted-foreground @2xl:grid ${COLUMNS}`}
        >
          <span>Producto</span>
          <span>Vencimiento</span>
          <span className="text-right">Precio</span>
          <span className="text-right">Cantidad</span>
        </div>

        <ul className="flex flex-col gap-3 @2xl:gap-0 @2xl:divide-y">
          {matches.map((product) => {
            const expiry = nearestExpiry(product.batches)

            return (
              <li key={product.id}>
                <Link
                  to={paths.product(product.id)}
                  state={FROM_LIST}
                  className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border bg-card p-4 text-left shadow-xs transition-colors hover:bg-muted/60 @2xl:rounded-none @2xl:border-0 @2xl:px-5 @2xl:py-3.5 @2xl:shadow-none @2xl:focus-visible:-outline-offset-2 ${COLUMNS}`}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold break-words">{product.name}</span>
                    <span className="text-sm break-words text-muted-foreground">
                      {product.brand.name}
                      {product.category && ` · ${product.category.name}`}
                    </span>
                  </span>

                  <span className="col-start-1 row-start-2 @2xl:col-start-2 @2xl:row-start-1">
                    {expiry ? (
                      <ExpiryInfo date={expiry} />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="hidden text-muted-foreground @2xl:inline"
                      >
                        —
                      </span>
                    )}
                  </span>

                  <span className="col-start-2 row-start-1 self-start text-right text-lg font-semibold text-primary tabular-nums @2xl:col-start-3 @2xl:self-center @2xl:text-base">
                    {formatCLP(product.sale_price)}
                  </span>

                  <span className="col-start-2 row-start-2 justify-self-end text-sm tabular-nums @2xl:col-start-4 @2xl:row-start-1">
                    <Badge variant={product.stock_quantity === 0 ? 'warning' : 'secondary'}
                      className={product.stock_quantity === 0 ? 'text-sm' : 'bg-muted text-sm'}
                    >
                      <span className="@2xl:sr-only">Cantidad: </span>
                      {product.stock_quantity}
                    </Badge>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

export default ProductList
