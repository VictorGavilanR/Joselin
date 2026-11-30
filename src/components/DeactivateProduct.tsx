import { Archive } from 'lucide-react'
import { useRef, useState } from 'react'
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

const REJECTED_ERROR = 'No se pudo desactivar el producto. Inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se desactivó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-deactivate'

interface DeactivateProductProps {
  product: Product
  disabled: boolean
  /** Explains why not, if the product cannot be deactivated right now. */
  canDeactivate: () => boolean
  /** Reports the write synchronously, before and after it. */
  onSavingChange: (isSaving: boolean) => void
  /** The server confirmed that the product is no longer active. */
  onDeactivated: () => void
}

/** Action of the edit page, saved apart from the product form. */
function DeactivateProduct({
  product,
  disabled,
  canDeactivate,
  onSavingChange,
  onDeactivated,
}: DeactivateProductProps) {
  const [isAsking, setIsAsking] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  async function deactivate() {
    if (isLocked.current) return

    if (!navigator.onLine) {
      setIsAsking(false)
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setIsSaving(true)
    onSavingChange(true)

    let result: SaveResult
    try {
      result = await setProductActive(product.id, false)
    } catch {
      result = 'unconfirmed'
    }

    isLocked.current = false
    setIsSaving(false)
    onSavingChange(false)

    if (result === 'saved') {
      toast.dismiss(UNCONFIRMED_TOAST_ID)
      toast.success('Producto desactivado')
      onDeactivated()
      return
    }

    setIsAsking(false)
    if (result === 'rejected') toast.error(REJECTED_ERROR)
    else showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_ERROR)
  }

  return (
    <section aria-labelledby="deactivate-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="deactivate-title" className="font-heading text-xl font-semibold">
          Desactivar
        </h2>
        <p className="text-sm text-muted-foreground">
          Si ya no vendes este producto, puedes dejar de mostrarlo. No se borra.
        </p>
      </div>

      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => {
          if (canDeactivate()) setIsAsking(true)
        }}
        className="sm:self-start"
      >
        <Archive aria-hidden="true" />
        Desactivar producto
      </Button>

      <AlertDialog
        open={isAsking}
        onOpenChange={(nextOpen) => {
          // Stays open while saving, which also keeps the rest of the page still.
          if (!nextOpen && !isLocked.current) setIsAsking(false)
        }}
      >
        <AlertDialogContent initialFocus={cancelRef}>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold">
              ¿Desactivar este producto?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base break-words">
              «{product.name}» ya no aparecerá en la lista de productos, el inicio ni las
              notificaciones. Puedes reactivarlo en Desactivados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
            <Button onClick={deactivate} disabled={isSaving} focusableWhenDisabled>
              {isSaving ? 'Desactivando…' : 'Desactivar'}
            </Button>
            <Button
              ref={cancelRef}
              variant="outline"
              disabled={isSaving}
              onClick={() => setIsAsking(false)}
            >
              Cancelar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

export default DeactivateProduct
