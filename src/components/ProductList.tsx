import { Link } from 'react-router'
import type { LoadState } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { nearestExpiry } from '../lib/date.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { matchesSearch } from '../lib/search.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'
import LoadError from './LoadError.tsx'

interface ProductListProps {
  products: LoadState<ProductWithNames[]>
  /** Filters by name. */
  query: string
  onRetry: () => void
}

function ProductList({ products, query, onRetry }: ProductListProps) {
  if (products.status === 'loading') {
    return <p role="status">Cargando productos…</p>
  }

  if (products.status === 'error') {
    return <LoadError message="No se pudieron cargar los productos." onRetry={onRetry} />
  }

  if (products.data.length === 0) {
    return <p>Todavía no hay productos. Agrega el primero.</p>
  }

  const matches = products.data.filter((product) => matchesSearch(product.name, query))

  if (matches.length === 0) {
    return <p role="status">No hay productos con ese nombre.</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {matches.map((product) => {
        const expiry = nearestExpiry(product.batches)

        return (
          <li key={product.id}>
            <Link
              to={paths.product(product.id)}
              state={FROM_LIST}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-secondary bg-white p-3 text-left"
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold break-words">{product.name}</span>
                <span className="text-sm">
                  {product.brand.name}
                  {product.category && ` · ${product.category.name}`}
                </span>
                {expiry && <ExpiryInfo date={expiry} />}
              </span>
              <span className="flex shrink-0 flex-col text-right">
                <span className="font-semibold text-primary">
                  {formatCLP(product.sale_price)}
                </span>
                <span className="text-sm">Cantidad: {product.stock_quantity}</span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default ProductList
