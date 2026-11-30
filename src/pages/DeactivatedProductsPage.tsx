import { Archive, ArchiveRestore } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { OFFLINE_ERROR, showUnconfirmedError } from '../components/saveFeedback.ts'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import { listInactiveProducts, setProductActive } from '../services/products.ts'
import type { SaveResult } from '../services/saveResult.ts'
import type { ProductWithNames } from '../types/product.ts'

const REJECTED_ERROR = 'No se pudo reactivar el producto. Inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se reactivó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'

function DeactivatedProductsPage() {
  const activeProducts = useLayoutData().products
  const { state, retry, refresh } = useLoad(listInactiveProducts)
  const [savingId, setSavingId] = useState<string | null>(null)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  // Confirmed by the server, so hidden without waiting for a reload.
  const [reactivatedIds, setReactivatedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)

  async function reactivate({ id }: ProductWithNames) {
    if (isLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setSavingId(id)

    let result: SaveResult
    try {
      result = await setProductActive(id, true)
    } catch {
      result = 'unconfirmed'
    }

    const toastId = `unconfirmed-reactivate-${id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success('Producto reactivado')
      setReactivatedIds((ids) => [...ids, id])
      // The row and its button are gone; keep the focus on the list.
      contentRef.current?.focus({ preventScroll: true })
    } else if (result === 'rejected') {
      toast.error(REJECTED_ERROR)
    } else {
      showUnconfirmedError(toastId, UNCONFIRMED_ERROR)
      // Shows what the server has.
      refresh()
    }

    if (result !== 'rejected') activeProducts.refresh()

    isLocked.current = false
    setSavingId(null)
  }

  const products =
    state.status === 'ready'
      ? state.data.filter((product) => !reactivatedIds.includes(product.id))
      : []

  return (
    <>
      <PageHeader
        title="Productos desactivados"
        detail="No aparecen en la lista de productos, el inicio ni las notificaciones."
      />

      <OfflineNotice />

      <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
        {state.status === 'loading' && (
          <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">Cargando productos desactivados…</span>
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-24 rounded-xl" />
            ))}
          </div>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudieron cargar los productos desactivados." onRetry={retry} />
        )}

        {state.status === 'ready' && products.length === 0 && (
          <Empty className="flex-none border border-secondary bg-card py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-14 rounded-full text-primary">
                <Archive aria-hidden="true" />
              </EmptyMedia>
              <p className="text-base font-medium">No hay productos desactivados.</p>
            </EmptyHeader>
          </Empty>
        )}

        {products.length > 0 && (
          <ul className="flex flex-col gap-3">
            {products.map((product) => (
              <li
                key={product.id}
                className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-semibold break-words">{product.name}</span>
                  <span className="text-sm break-words text-muted-foreground">
                    {product.brand.name}
                    {product.category && ` · ${product.category.name}`}
                    {` · Cantidad: ${product.stock_quantity}`}
                  </span>
                </div>
                <Button
                  variant="outline"
                  aria-label={`Reactivar ${product.name}`}
                  onClick={() => reactivate(product)}
                  // One at a time.
                  disabled={savingId !== null}
                  focusableWhenDisabled
                >
                  <ArchiveRestore aria-hidden="true" />
                  {savingId === product.id ? 'Reactivando…' : 'Reactivar'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

export default DeactivatedProductsPage
