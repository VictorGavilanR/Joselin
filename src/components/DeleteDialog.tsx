import { useRef, useState, type ComponentProps } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { deleteProduct, type DeleteResult } from '../services/products.ts'
import type { Product } from '../types/product.ts'
import {
  OFFLINE_ERROR,
  PRODUCT_GONE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from './saveFeedback.ts'
import { Spinner } from './Spinner.tsx'

const REJECTED_ERROR = 'No se pudo eliminar el producto. Inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se eliminó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'

function inUseError({ name, is_active }: Product) {
  const advice = is_active ? 'Si ya no lo vendes, desactívalo.' : 'Puede quedar desactivado.'
  return `No se puede eliminar «${name}» porque tiene registros que dependen de él. ${advice}`
}

interface DeleteDialogProps {
  /** Keep it set while the dialog closes, so its text does not change. */
  product: Product | null
  open: boolean
  onClose: () => void
  /** The server confirmed that the product no longer exists. */
  onDeleted: () => void
  /** The product may or may not have been deleted. */
  onUnconfirmed?: () => void
  /** The product no longer exists, so the list it came from is out of date. */
  onNotFound?: () => void
  finalFocus?: ComponentProps<typeof AlertDialogContent>['finalFocus']
}

/** Asks for confirmation and deletes the product for good. */
function DeleteDialog({
  product,
  open,
  onClose,
  onDeleted,
  onUnconfirmed,
  onNotFound,
  finalFocus,
}: DeleteDialogProps) {
  const isOnline = useOnlineStatus()
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  async function remove() {
    // A dialog that is closing can still be clicked.
    if (isLocked.current || !open || !product) return

    if (!navigator.onLine) {
      onClose()
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setIsSaving(true)

    let result: DeleteResult
    try {
      result = await deleteProduct(product.id)
    } catch {
      result = 'unconfirmed'
    }

    isLocked.current = false
    setIsSaving(false)

    const toastId = `unconfirmed-delete-${product.id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success('Producto eliminado')
      onDeleted()
      return
    }

    onClose()
    if (result === 'in-use') {
      toast.error(inUseError(product))
    } else if (result === 'not-found') {
      toast.error(PRODUCT_GONE_ERROR)
      onNotFound?.()
    } else if (result === 'no-session') {
      toast.error(SESSION_ENDED_ERROR)
    } else if (result === 'rejected') {
      toast.error(REJECTED_ERROR)
    } else {
      showUnconfirmedError(toastId, UNCONFIRMED_ERROR)
      onUnconfirmed?.()
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Stays open while saving, which also keeps the rest of the page still.
        if (!nextOpen && !isLocked.current) onClose()
      }}
    >
      <AlertDialogContent initialFocus={cancelRef} finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-semibold">
            ¿Eliminar este producto?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base break-words">
            «{product?.name}» y su stock se borrarán para siempre. No se puede deshacer.
            {product?.is_active && ' Si solo quieres dejar de verlo, desactívalo.'}
          </AlertDialogDescription>
          {!isOnline && (
            <p role="status" className="text-sm font-medium text-destructive">
              Sin conexión. Conéctate para eliminarlo.
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
          <Button
            onClick={remove}
            disabled={isSaving || !isOnline}
            focusableWhenDisabled
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
          >
            {isSaving && <Spinner />}
            {isSaving ? 'Eliminando…' : 'Eliminar'}
          </Button>
          <Button ref={cancelRef} variant="outline" disabled={isSaving} onClick={onClose}>
            Cancelar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default DeleteDialog
