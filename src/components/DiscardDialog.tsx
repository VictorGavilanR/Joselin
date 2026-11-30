import type { Ref } from 'react'
import { primaryButtonClass, secondaryButtonClass } from './classNames.ts'

interface DiscardDialogProps {
  /** Open it with `showModal()`. */
  ref: Ref<HTMLDialogElement>
  /** Called on closing; `false` keeps editing. */
  onAnswer: (discard: boolean) => void
}

/**
 * Asks before unsaved changes are lost. As a modal dialog it traps the focus,
 * gives it back on closing and closes with Escape, which keeps editing.
 */
function DiscardDialog({ ref, onAnswer }: DiscardDialogProps) {
  return (
    <dialog
      ref={ref}
      onClose={(event) => onAnswer(event.currentTarget.returnValue === 'discard')}
      aria-labelledby="discard-title"
      aria-describedby="discard-body"
      className="m-auto w-80 max-w-[calc(100%-2rem)] rounded-lg bg-white p-4 text-foreground backdrop:bg-foreground/50"
    >
      {/* `method="dialog"` closes the dialog from either button. */}
      <form method="dialog" className="flex flex-col gap-3">
        <h2 id="discard-title" className="text-xl font-semibold text-primary">
          ¿Salir sin guardar?
        </h2>
        <p id="discard-body">Los cambios que hiciste se van a perder.</p>
        {/* First button, so it gets the focus when the dialog opens. */}
        <button type="submit" className={primaryButtonClass}>
          Seguir editando
        </button>
        <button type="submit" value="discard" className={secondaryButtonClass}>
          Descartar cambios
        </button>
      </form>
    </dialog>
  )
}

export default DiscardDialog
