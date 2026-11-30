import { useRef } from 'react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

interface DiscardDialogProps {
  open: boolean
  /** `false` keeps editing. */
  onAnswer: (discard: boolean) => void
}

/**
 * Asks before unsaved changes are lost. As a modal alert dialog it traps the
 * focus, gives it back on closing and closes with Escape, which keeps editing.
 */
function DiscardDialog({ open, onAnswer }: DiscardDialogProps) {
  const keepRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onAnswer(false)
      }}
    >
      <AlertDialogContent initialFocus={keepRef}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-semibold">
            ¿Salir sin guardar?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Los cambios que hiciste se van a perder.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
          <Button ref={keepRef} onClick={() => onAnswer(false)}>
            Seguir editando
          </Button>
          <Button variant="outline" onClick={() => onAnswer(true)}>
            Descartar cambios
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default DiscardDialog
