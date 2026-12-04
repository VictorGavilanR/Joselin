import { Archive } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import DeactivateDialog from './DeactivateDialog.tsx'
import type { DeactivationSubject } from './deactivation.ts'

interface DeactivateSectionProps {
  subject: DeactivationSubject
  item: { id: string; name: string }
  disabled: boolean
  /** Explains why not, if the record cannot be deactivated right now. */
  canDeactivate: () => boolean
  /** Reports the write synchronously, before and after it. */
  onSavingChange: (isSaving: boolean) => void
  /** The server confirmed that the record is no longer active. */
  onDeactivated: () => void
}

/** Action of an edit page, saved apart from its form. */
function DeactivateSection({
  subject,
  item,
  disabled,
  canDeactivate,
  onSavingChange,
  onDeactivated,
}: DeactivateSectionProps) {
  const [isAsking, setIsAsking] = useState(false)

  return (
    <section aria-labelledby="deactivate-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="deactivate-title" className="font-heading text-xl font-semibold">
          Desactivar
        </h2>
        <p className="text-sm text-muted-foreground">{subject.sectionText}</p>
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
        {subject.buttonLabel}
      </Button>

      <DeactivateDialog
        subject={subject}
        item={item}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onSavingChange={onSavingChange}
        onDeactivated={onDeactivated}
        // Gone either way: the page closes as after deactivating, and the list
        // it returns to is reloaded.
        onNotFound={onDeactivated}
      />
    </section>
  )
}

export default DeactivateSection
