import { PartyPopper, RotateCw } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface RaffleWinnerDialogProps {
  /** Keep it set while the dialog closes, so its text does not change. */
  winnerName: string | null
  prize: string | null
  open: boolean
  onClose: () => void
  /** `undefined` when too few entries would be left to spin again. */
  onRemoveAndSpin?: () => void
  finalFocus?: ComponentProps<typeof DialogContent>['finalFocus']
}

/** Shows who won the spin. */
function RaffleWinnerDialog({
  winnerName,
  prize,
  open,
  onClose,
  onRemoveAndSpin,
  finalFocus,
}: RaffleWinnerDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <DialogContent finalFocus={finalFocus} className="text-center">
        <DialogHeader className="items-center gap-3">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <PartyPopper aria-hidden="true" className="size-7" />
          </span>
          <DialogTitle className="font-heading text-2xl leading-tight font-semibold break-words">
            ¡Ganó {winnerName}!
          </DialogTitle>
          <DialogDescription className="text-base break-words">
            {prize ? `Premio: ${prize}` : 'Quedó guardado en la lista de ganadores.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
          <Button onClick={onClose}>Listo</Button>
          {onRemoveAndSpin && (
            <Button variant="outline" onClick={onRemoveAndSpin}>
              <RotateCw aria-hidden="true" />
              Quitar y girar otra vez
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default RaffleWinnerDialog
