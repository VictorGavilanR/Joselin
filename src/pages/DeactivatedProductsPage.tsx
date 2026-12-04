import { Archive, ArchiveRestore, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import DeleteDialog from '../components/DeleteDialog.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { EmptyList } from '../components/ProductList.tsx'
import ProductTable from '../components/ProductTable.tsx'
import RowAction from '../components/RowAction.tsx'
import RowActionsMenu from '../components/RowActionsMenu.tsx'
import {
  OFFLINE_ERROR,
  PRODUCT_GONE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import {
  listInactiveProducts,
  setProductActive,
  type ProductWriteResult,
} from '../services/products.ts'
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
  // Reactivated or deleted, as confirmed by the server: hidden without a reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const isOnline = useOnlineStatus()
  // The product stays set while the dialog closes.
  const [deleteTarget, setDeleteTarget] = useState<ProductWithNames | null>(null)
  const [isAskingDelete, setIsAskingDelete] = useState(false)
  const isRowGone = useRef(false)

  async function reactivate({ id }: ProductWithNames) {
    if (isLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setSavingId(id)

    let result: ProductWriteResult
    try {
      result = await setProductActive(id, true)
    } catch {
      result = 'unconfirmed'
    }

    const toastId = `unconfirmed-reactivate-${id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success('Producto reactivado')
      setRemovedIds((ids) => [...ids, id])
      // The row and its button are gone; keep the focus on the list.
      contentRef.current?.focus({ preventScroll: true })
    } else if (result === 'not-found') {
      toast.error(PRODUCT_GONE_ERROR)
      refresh()
    } else if (result === 'no-session') {
      toast.error(SESSION_ENDED_ERROR)
    } else if (result === 'rejected') {
      toast.error(REJECTED_ERROR)
    } else {
      showUnconfirmedError(toastId, UNCONFIRMED_ERROR)
      // Shows what the server has.
      refresh()
    }

    if (result === 'saved' || result === 'unconfirmed') activeProducts.refresh()

    isLocked.current = false
    setSavingId(null)
  }

  const products =
    state.status === 'ready'
      ? state.data.filter((product) => !removedIds.includes(product.id))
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
          <LoadingStatus label="Cargando productos desactivados…">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-24 rounded-xl" />
            ))}
          </LoadingStatus>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudieron cargar los productos desactivados." onRetry={retry} />
        )}

        {state.status === 'ready' && products.length === 0 && (
          <EmptyList icon={Archive}>No hay productos desactivados.</EmptyList>
        )}

        {products.length > 0 && (
          <section
            aria-label="Productos desactivados"
            className="overflow-hidden rounded-xl border bg-card shadow-xs"
          >
            <ProductTable
              products={products}
              renderActions={(product) => (
                <>
                  <RowAction
                    label={savingId === product.id ? 'Reactivando…' : 'Reactivar'}
                    ariaLabel={`Reactivar ${product.name}`}
                    icon={ArchiveRestore}
                    isBusy={savingId === product.id}
                    onClick={() => reactivate(product)}
                    // One at a time.
                    disabled={savingId !== null}
                    alwaysShowLabel
                    className="flex-1 @4xl:flex-none"
                  />
                  <RowActionsMenu
                    itemName={product.name}
                    isOffline={!isOnline}
                    actions={[
                      {
                        label: 'Eliminar',
                        icon: Trash2,
                        isDestructive: true,
                        disabled: savingId !== null || !isOnline,
                        onSelect: () => {
                          isRowGone.current = false
                          setDeleteTarget(product)
                          setIsAskingDelete(true)
                        },
                      },
                    ]}
                  />
                </>
              )}
            />
          </section>
        )}
      </div>

      <DeleteDialog
        product={deleteTarget}
        open={isAskingDelete}
        onClose={() => setIsAskingDelete(false)}
        onDeleted={() => {
          isRowGone.current = true
          setIsAskingDelete(false)
          if (deleteTarget) setRemovedIds((ids) => [...ids, deleteTarget.id])
        }}
        // Shows what the server has.
        onUnconfirmed={refresh}
        onNotFound={refresh}
        // After deleting, the row and its button are gone; keep the focus on the list.
        finalFocus={() => {
          if (!isRowGone.current) return true
          contentRef.current?.focus({ preventScroll: true })
          return false
        }}
      />
    </>
  )
}

export default DeactivatedProductsPage
