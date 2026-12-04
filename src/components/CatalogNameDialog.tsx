import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import {
  catalogNameSchema,
  MAX_CATALOG_NAME_LENGTH,
  type CatalogNameData,
  type CatalogNameValues,
} from '../lib/catalogSchema.ts'
import type { CatalogSaveResult } from '../services/catalog.ts'
import { errorProps } from './errorProps.ts'
import Field from './Field.tsx'
import { SESSION_ENDED_ERROR, OFFLINE_ERROR, showUnconfirmedError } from './saveFeedback.ts'
import { Spinner } from './Spinner.tsx'

interface CatalogNameDialogProps<T> {
  open: boolean
  onClose: () => void
  title: string
  description: string
  /** Label of the name field, such as "Nombre de la marca". */
  label: string
  /** Name shown when the dialog opens; empty to create. */
  initialName?: string
  /** Shown when the name is already taken. */
  duplicateMessage: string
  /** Shown when the server confirmed the save. */
  successMessage: string
  /** Shown when the save could not be confirmed. */
  unconfirmedMessage: string
  save: (name: string) => Promise<CatalogSaveResult<T>>
  /** The server confirmed the save. */
  onSaved: (item: T) => void
  /** The save may or may not have happened. */
  onUnconfirmed?: () => void
}

const REJECTED_ERROR = 'No se pudo guardar. Revisa el nombre e inténtalo de nuevo.'

/** Small dialog that asks for a name: a new brand, a new or renamed category. */
function CatalogNameDialog<T>({
  open,
  onClose,
  title,
  description,
  label,
  initialName = '',
  duplicateMessage,
  successMessage,
  unconfirmedMessage,
  save,
  onSaved,
  onUnconfirmed,
}: CatalogNameDialogProps<T>) {
  const isOnline = useOnlineStatus()
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<CatalogNameValues, unknown, CatalogNameData>({
    resolver: zodResolver(catalogNameSchema),
    defaultValues: { name: initialName },
    reValidateMode: 'onChange',
  })

  // Starts afresh each time it opens, with the current name.
  useEffect(() => {
    if (open) reset({ name: initialName })
  }, [open, initialName, reset])

  async function submit({ name }: CatalogNameData) {
    if (isLocked.current || !open) return
    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setIsSaving(true)

    let outcome: CatalogSaveResult<T>
    try {
      outcome = await save(name)
    } catch {
      outcome = { result: 'unconfirmed' }
    }

    isLocked.current = false
    setIsSaving(false)

    switch (outcome.result) {
      case 'saved':
        toast.success(successMessage)
        onSaved(outcome.item)
        return
      case 'duplicate':
        setError('name', { message: duplicateMessage })
        setFocus('name')
        return
      case 'no-session':
        toast.error(SESSION_ENDED_ERROR)
        return
      case 'unconfirmed':
        onClose()
        showUnconfirmedError('unconfirmed-catalog-save', unconfirmedMessage)
        onUnconfirmed?.()
        return
      default:
        toast.error(REJECTED_ERROR)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Stays open while saving.
        if (!nextOpen && !isLocked.current) onClose()
      }}
    >
      <DialogContent>
        <form
          noValidate
          onSubmit={(event) => {
            // The dialog can be opened from inside another form.
            event.stopPropagation()
            handleSubmit(submit, () => setFocus('name'))(event)
          }}
          className="flex flex-col gap-4"
        >
          <DialogHeader className="pr-10">
            <DialogTitle className="text-xl leading-tight font-semibold">{title}</DialogTitle>
            <DialogDescription className="text-base">{description}</DialogDescription>
          </DialogHeader>

          <Field id="catalog-name" label={label} error={errors.name?.message}>
            <Input
              id="catalog-name"
              autoComplete="off"
              maxLength={MAX_CATALOG_NAME_LENGTH}
              disabled={isSaving}
              {...register('name')}
              {...errorProps('catalog-name', errors.name?.message)}
            />
          </Field>

          {!isOnline && (
            <p role="status" className="text-sm font-medium text-destructive">
              Sin conexión. Conéctate para guardar.
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isOnline} focusableWhenDisabled>
              {isSaving && <Spinner />}
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default CatalogNameDialog
