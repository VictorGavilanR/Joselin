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

interface SignOutDialogProps {
  open: boolean
  /** `false` stays signed in. */
  onAnswer: (signOut: boolean) => void
}

/**
 * Asks before signing out. The focus starts on "Cancelar", so a stray Enter
 * keeps the session; Escape also cancels.
 */
function SignOutDialog({ open, onAnswer }: SignOutDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onAnswer(false)
      }}
    >
      <AlertDialogContent initialFocus={cancelRef}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-semibold">¿Cerrar sesión?</AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Vas a salir de tu cuenta en este dispositivo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
          <Button onClick={() => onAnswer(true)}>Cerrar sesión</Button>
          <Button ref={cancelRef} variant="outline" onClick={() => onAnswer(false)}>
            Cancelar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default SignOutDialog
