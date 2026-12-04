import { Archive, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import DeactivateDialog from '../components/DeactivateDialog.tsx'
import { PRODUCT_DEACTIVATION } from '../components/deactivation.ts'
import DeleteDialog from '../components/DeleteDialog.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import ProductFiltersBar from '../components/ProductFiltersBar.tsx'
import ProductList from '../components/ProductList.tsx'
import ProductStatusCards from '../components/ProductStatusCards.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import {
  countByStatus,
  filtersFromParams,
  filtersToSearch,
  needsAttention,
  NO_FILTERS,
  type ProductFilters,
  type StatusFilter,
} from '../lib/productFilters.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { listFormOptions } from '../services/products.ts'
import type { ProductWithNames } from '../types/product.ts'

/** "40 productos activos · 6 necesitan atención". */
function summaryText(products: ProductWithNames[]) {
  const total = products.length
  const active = total === 1 ? '1 producto activo' : `${total} productos activos`
  const attention = products.filter(needsAttention).length
  if (attention === 0) return active
  return `${active} · ${attention === 1 ? '1 necesita' : `${attention} necesitan`} atención`
}

function ProductListPage() {
  const { products } = useLayoutData()
  const options = useLoad(listFormOptions)
  // The address holds the search, filters and order, so they survive a reload
  // and the way back from a form, and can be shared.
  const [searchParams] = useSearchParams()
  const filters = filtersFromParams(searchParams)
  const navigate = useNavigate()
  // The product stays set while a dialog closes.
  const [target, setTarget] = useState<ProductWithNames | null>(null)
  const [asking, setAsking] = useState<'deactivate' | 'delete' | null>(null)
  // Confirmed by the server, so hidden without waiting for the reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const isRowGone = useRef(false)

  const { state } = products
  const shown =
    state.status === 'ready'
      ? { ...state, data: state.data.filter((product) => !removedIds.includes(product.id)) }
      : state

  function changeFilters(next: ProductFilters) {
    // Replace: typing a search must not fill the history. Sync, so the search
    // field shows each key at once and keeps its cursor.
    navigate({ search: filtersToSearch(next) }, { replace: true, flushSync: true })
  }

  function toggleStatus(status: StatusFilter) {
    changeFilters({
      ...filters,
      status: filters.status.includes(status)
        ? filters.status.filter((value) => value !== status)
        : [...filters.status, status],
    })
  }

  // The button goes away with the filters; the search is where to start again.
  function clearFilters() {
    changeFilters({ ...NO_FILTERS, sort: filters.sort })
    searchRef.current?.focus()
  }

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
      <PageHeader
        title="Lista de productos"
        detail={shown.status === 'ready' ? summaryText(shown.data) : undefined}
      >
        {/* On phones the main action goes first, and both fill the width. */}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Link
            to={paths.inactiveProducts}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            <Archive aria-hidden="true" />
            Ver desactivados
          </Link>
          <Link to={paths.newProduct} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
            <Plus aria-hidden="true" />
            Añadir producto
          </Link>
        </div>
      </PageHeader>

      <OfflineNotice />

      {shown.status === 'ready' && shown.data.length > 0 && (
        <ProductStatusCards
          counts={countByStatus(shown.data)}
          selected={filters.status}
          onToggle={toggleStatus}
        />
      )}

      <section
        aria-label="Productos"
        className="@container overflow-hidden rounded-xl border bg-card shadow-xs"
      >
        <ProductFiltersBar
          filters={filters}
          onChange={changeFilters}
          options={options.state}
          onRetryOptions={options.retry}
          searchRef={searchRef}
        />

        <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
          <ProductList
            products={shown}
            filters={filters}
            onRetry={products.retry}
            onClearFilters={clearFilters}
            onDeactivate={(product) => ask('deactivate', product)}
            onDelete={(product) => ask('delete', product)}
          />
        </div>
      </section>

      <DeactivateDialog
        subject={PRODUCT_DEACTIVATION}
        item={target}
        open={asking === 'deactivate'}
        onClose={() => setAsking(null)}
        onDeactivated={handleRemoved}
        // Shows what the server has.
        onUnconfirmed={products.refresh}
        onNotFound={products.refresh}
        finalFocus={finalFocus}
      />

      <DeleteDialog
        product={target}
        open={asking === 'delete'}
        onClose={() => setAsking(null)}
        onDeleted={handleRemoved}
        onUnconfirmed={products.refresh}
        onNotFound={products.refresh}
        finalFocus={finalFocus}
      />
    </>
  )
}

export default ProductListPage
