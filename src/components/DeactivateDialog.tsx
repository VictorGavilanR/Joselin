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
import { setProductActive } from '../services/products.ts'
import type { SaveResult } from '../services/saveResult.ts'
import type { Product } from '../types/product.ts'
import { OFFLINE_ERROR, showUnconfirmedError } from './saveFeedback.ts'
import { Spinner } from './Spinner.tsx'

const REJECTED_ERROR = 'No se pudo desactivar el producto. Inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se desactivó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'

interface DeactivateDialogProps {
  /** Keep it set while the dialog closes, so its text does not change. */
  product: Product | null
  open: boolean
  onClose: () => void
  /** Reports the write synchronously, before and after it. */
  onSavingChange?: (isSaving: boolean) => void
  /** The server confirmed that the product is no longer active. */
  onDeactivated: () => void
  /** The product may or may not have been deactivated. */
  onUnconfirmed?: () => void
  finalFocus?: ComponentProps<typeof AlertDialogContent>['finalFocus']
}

/** Asks for confirmation and deactivates the product. */
function DeactivateDialog({
  product,
  open,
  onClose,
  onSavingChange,
  onDeactivated,
  onUnconfirmed,
  finalFocus,
}: DeactivateDialogProps) {
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  async function deactivate() {
    // A dialog that is closing can still be clicked.
    if (isLocked.current || !open || !product) return

    if (!navigator.onLine) {
      onClose()
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setIsSaving(true)
    onSavingChange?.(true)

    let result: SaveResult
    try {
      result = await setProductActive(product.id, false)
    } catch {
      result = 'unconfirmed'
    }

    isLocked.current = false
    setIsSaving(false)
    onSavingChange?.(false)

    const toastId = `unconfirmed-deactivate-${product.id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success('Producto desactivado')
      onDeactivated()
      return
    }

    onClose()
    if (result === 'rejected') {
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
            ¿Desactivar este producto?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base break-words">
            «{product?.name}» ya no aparecerá en la lista de productos, el inicio ni las
            notificaciones. Puedes reactivarlo en Desactivados.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
          <Button onClick={deactivate} disabled={isSaving} focusableWhenDisabled>
            {isSaving && <Spinner />}
            {isSaving ? 'Desactivando…' : 'Desactivar'}
          </Button>
          <Button ref={cancelRef} variant="outline" disabled={isSaving} onClick={onClose}>
            Cancelar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default DeactivateDialog
