import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import DeactivateDialog from '../components/DeactivateDialog.tsx'
import { PRODUCT_DEACTIVATION } from '../components/deactivation.ts'
import DeleteDialog from '../components/DeleteDialog.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import ProductFiltersBar from '../components/ProductFiltersBar.tsx'
import ProductList from '../components/ProductList.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { listFormOptions } from '../services/products.ts'
import type { ProductWithNames } from '../types/product.ts'

function ProductListPage() {
  const { products, filters, setFilters } = useLayoutData()
  const options = useLoad(listFormOptions)
  // The product stays set while a dialog closes.
  const [target, setTarget] = useState<ProductWithNames | null>(null)
  const [asking, setAsking] = useState<'deactivate' | 'delete' | null>(null)
  // Confirmed by the server, so hidden without waiting for the reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const isRowGone = useRef(false)

  const { state } = products
  const shown =
    state.status === 'ready'
      ? { ...state, data: state.data.filter((product) => !removedIds.includes(product.id)) }
      : state

  function ask(action: 'deactivate' | 'delete', product: ProductWithNames) {
    isRowGone.current = false
    setTarget(product)
    setAsking(action)
  }

  function handleRemoved() {
    isRowGone.current = true
    setAsking(null)
    if (target) setRemovedIds((ids) => [...ids, target.id])
    // Updates the home counts and the notifications.
    products.refresh()
  }

  // After removing, the row and its button are gone; keep the focus on the
  // list. Returning the container would focus its first control.
  function finalFocus() {
    if (!isRowGone.current) return true
    contentRef.current?.focus({ preventScroll: true })
    return false
  }

  return (
    <>
      <PageHeader title="Lista de productos">
        <Link to={paths.newProduct} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
          <Plus aria-hidden="true" />
          Añadir producto
        </Link>
      </PageHeader>

      <OfflineNotice />

      <ProductFiltersBar
        filters={filters}
        onChange={setFilters}
        options={options.state}
        onRetryOptions={options.retry}
      />

      <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
        <ProductList
          products={shown}
          filters={filters}
          onRetry={products.retry}
          onDeactivate={(product) => ask('deactivate', product)}
          onDelete={(product) => ask('delete', product)}
        />
      </div>

      <DeactivateDialog
        subject={PRODUCT_DEACTIVATION}
        item={target}
        open={asking === 'deactivate'}
        onClose={() => setAsking(null)}
        onDeactivated={handleRemoved}
        // Shows what the server has.
        onUnconfirmed={products.refresh}
        finalFocus={finalFocus}
      />

      <DeleteDialog
        product={target}
        open={asking === 'delete'}
        onClose={() => setAsking(null)}
        onDeleted={handleRemoved}
        onUnconfirmed={products.refresh}
        finalFocus={finalFocus}
      />
    </>
  )
}

export default ProductListPage
