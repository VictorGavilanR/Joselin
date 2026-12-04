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
import type { ProductError, SaveResult } from '../services/saveResult.ts'
import type { DeactivationSubject } from './deactivation.ts'
import { OFFLINE_ERROR, SESSION_ENDED_ERROR, showUnconfirmedError } from './saveFeedback.ts'
import { Spinner } from './Spinner.tsx'

interface DeactivateDialogProps {
  /** A product or a customer, with its texts. */
  subject: DeactivationSubject
  /** Keep it set while the dialog closes, so its text does not change. */
  item: { id: string; name: string } | null
  open: boolean
  onClose: () => void
  /** Reports the write synchronously, before and after it. */
  onSavingChange?: (isSaving: boolean) => void
  /** The server confirmed that the record is no longer active. */
  onDeactivated: () => void
  /** The record may or may not have been deactivated. */
  onUnconfirmed?: () => void
  /** The record no longer exists, so the list it came from is out of date. */
  onNotFound?: () => void
  finalFocus?: ComponentProps<typeof AlertDialogContent>['finalFocus']
}

/** Asks for confirmation and deactivates a product or a customer. */
function DeactivateDialog({
  subject,
  item,
  open,
  onClose,
  onSavingChange,
  onDeactivated,
  onUnconfirmed,
  onNotFound,
  finalFocus,
}: DeactivateDialogProps) {
  const isOnline = useOnlineStatus()
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  async function deactivate() {
    // A dialog that is closing can still be clicked.
    if (isLocked.current || !open || !item) return

    if (!navigator.onLine) {
      onClose()
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setIsSaving(true)
    onSavingChange?.(true)

    let result: SaveResult | ProductError
    try {
      result = await subject.setActive(item.id, false)
    } catch {
      result = 'unconfirmed'
    }

    isLocked.current = false
    setIsSaving(false)
    onSavingChange?.(false)

    const toastId = `unconfirmed-deactivate-${subject.kind}-${item.id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success(subject.saved)
      onDeactivated()
      return
    }

    onClose()
    if (result === 'not-found') {
      toast.error(subject.notFound)
      onNotFound?.()
    } else if (result === 'no-session') {
      toast.error(SESSION_ENDED_ERROR)
    } else if (result === 'rejected') {
      toast.error(subject.rejected)
    } else {
      showUnconfirmedError(toastId, subject.unconfirmed)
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
            {subject.dialogTitle}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base break-words">
            {subject.dialogDescription(item?.name ?? '')}
          </AlertDialogDescription>
          {!isOnline && (
            <p role="status" className="text-sm font-medium text-destructive">
              {subject.offline}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
          <Button onClick={deactivate} disabled={isSaving || !isOnline} focusableWhenDisabled>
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
