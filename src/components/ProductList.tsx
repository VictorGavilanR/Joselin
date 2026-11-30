import { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { nearestExpiry } from '../lib/date.ts'
import { listActiveProducts } from '../services/products.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'
import LoadError from './LoadError.tsx'

interface ProductListProps {
  onSelect: (product: ProductWithNames) => void
}

function ProductList({ onSelect }: ProductListProps) {
  const { state, retry } = useLoad(listActiveProducts)

  if (state.status === 'loading') {
    return <p role="status">Cargando productos…</p>
  }

  if (state.status === 'error') {
    return <LoadError message="No se pudieron cargar los productos." onRetry={retry} />
  }

  if (state.data.length === 0) {
    return <p>Todavía no hay productos. Agrega el primero.</p>
  }

  return (
    <ul className="flex flex-col gap-2">
      {state.data.map((product) => {
        const expiry = nearestExpiry(product.batches)

        return (
          <li key={product.id}>
            <button
              type="button"
              onClick={() => onSelect(product)}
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
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default ProductList
