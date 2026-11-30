import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import DeactivateDialog from '../components/DeactivateDialog.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import ProductList from '../components/ProductList.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'

function ProductListPage() {
  const { products, query } = useLayoutData()
  // The product stays set while the dialog closes.
  const [target, setTarget] = useState<ProductWithNames | null>(null)
  const [isAsking, setIsAsking] = useState(false)
  // Confirmed by the server, so hidden without waiting for the reload.
  const [deactivatedIds, setDeactivatedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const isRowGone = useRef(false)

  const { state } = products
  const shown =
    state.status === 'ready'
      ? {
          ...state,
          data: state.data.filter((product) => !deactivatedIds.includes(product.id)),
        }
      : state

  return (
    <>
      <PageHeader title="Productos">
        <Link to={paths.newProduct} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
          <Plus aria-hidden="true" />
          Agregar producto
        </Link>
      </PageHeader>

      <OfflineNotice />

      <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
        <ProductList
          products={shown}
          query={query}
          onRetry={products.retry}
          onDeactivate={(product) => {
            isRowGone.current = false
            setTarget(product)
            setIsAsking(true)
          }}
        />
      </div>

      <DeactivateDialog
        product={target}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onDeactivated={() => {
          isRowGone.current = true
          setIsAsking(false)
          if (target) setDeactivatedIds((ids) => [...ids, target.id])
          // Updates the home counts and the notifications.
          products.refresh()
        }}
        // Shows what the server has.
        onUnconfirmed={products.refresh}
        // After deactivating, the row and its button are gone; keep the focus on
        // the list. Returning the container would focus its first control.
        finalFocus={() => {
          if (!isRowGone.current) return true
          contentRef.current?.focus({ preventScroll: true })
          return false
        }}
      />
    </>
  )
}

export default ProductListPage
