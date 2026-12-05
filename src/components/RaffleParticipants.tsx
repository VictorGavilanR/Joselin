import { ClipboardList, Plus, UserMinus, Users } from 'lucide-react'
import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'
import { MAX_PARTICIPANT_NAME, parseNameList, participantsText } from '../lib/raffleSchema.ts'
import { normalizeName } from '../lib/search.ts'
import type { Participant } from '../types/raffle.ts'
import { errorProps } from './errorProps.ts'
import Field from './Field.tsx'

const REPEATED_WARNING =
  'Este nombre ya está en la lista. Si lo agregas otra vez, tendrá más posibilidades de ganar.'

interface RaffleParticipantsProps {
  participants: Participant[]
  /** While the wheel spins, nobody can be added or removed. */
  disabled: boolean
  onAdd: (names: string[]) => void
  onRemove: (id: string) => void
}

/** The entries of a raffle: add one by one or paste a list, and remove. */
function RaffleParticipants({ participants, disabled, onAdd, onRemove }: RaffleParticipantsProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const [isPasteOpen, setIsPasteOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const headingId = useId()

  // How many times each name is on the list, compared as the search does.
  const counts = useMemo(() => {
    const byName = new Map<string, number>()
    for (const participant of participants) {
      const key = normalizeName(participant.name)
      byName.set(key, (byName.get(key) ?? 0) + 1)
    }
    return byName
  }, [participants])

  const isRepeated = name.trim() !== '' && counts.has(normalizeName(name))

  function add(event: FormEvent) {
    event.preventDefault()
    if (disabled) return
    const trimmed = name.trim().replace(/\s+/g, ' ')
    if (trimmed === '') {
      setError('Escribe un nombre.')
    } else {
      onAdd([trimmed])
      setName('')
      setError(undefined)
    }
    // Stays in the field, ready for the next name.
    inputRef.current?.focus()
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={headingId} className="font-heading text-xl font-semibold">
          Participantes
        </h2>
        <span role="status" className="text-muted-foreground">
          {participantsText(participants.length)}
        </span>
      </div>

      <form onSubmit={add} noValidate className="flex flex-col gap-2">
        <Field id="participant-name" label="Nombre" error={error}>
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              id="participant-name"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={MAX_PARTICIPANT_NAME}
              placeholder="Ej. María Pérez"
              value={name}
              disabled={disabled}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError(undefined)
              }}
              {...errorProps('participant-name', error)}
              aria-describedby={
                [error && 'participant-name-error', isRepeated && 'participant-name-repeated']
                  .filter(Boolean)
                  .join(' ') || undefined
              }
            />
            <Button type="submit" disabled={disabled} focusableWhenDisabled className="shrink-0">
              <Plus aria-hidden="true" />
              Agregar
            </Button>
          </div>
        </Field>
        {isRepeated && (
          <p id="participant-name-repeated" className="text-sm text-muted-foreground">
            {REPEATED_WARNING}
          </p>
        )}
      </form>

      <Button
        variant="outline"
        disabled={disabled}
        focusableWhenDisabled
        onClick={() => setIsPasteOpen(true)}
        className="sm:self-start"
      >
        <ClipboardList aria-hidden="true" />
        Pegar lista
      </Button>

      {participants.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-center text-muted-foreground">
          <Users aria-hidden="true" className="size-6 text-primary" />
          Todavía no hay participantes. Agrega al menos dos para girar.
        </div>
      ) : (
        <ul className="max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border">
          {participants.map((participant) => (
            <li key={participant.id} className="flex min-h-12 items-center gap-2 py-0.5 pr-1 pl-3">
              <span className="min-w-0 flex-1 break-words">{participant.name}</span>
              {(counts.get(normalizeName(participant.name)) ?? 0) > 1 && (
                <Badge variant="outline">Repetido</Badge>
              )}
              <Button
                variant="ghost"
                disabled={disabled}
                focusableWhenDisabled
                aria-label={`Quitar a ${participant.name}`}
                onClick={() => onRemove(participant.id)}
                className="shrink-0 text-muted-foreground hover:text-destructive"
              >
                <UserMinus aria-hidden="true" />
                <span className="max-sm:sr-only">Quitar</span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      <PasteListDialog
        open={isPasteOpen}
        onClose={() => setIsPasteOpen(false)}
        onAdd={(names) => {
          onAdd(names)
          setIsPasteOpen(false)
        }}
      />
    </section>
  )
}

interface PasteListDialogProps {
  open: boolean
  onClose: () => void
  onAdd: (names: string[]) => void
}

/** Adds many names at once, one per line. */
function PasteListDialog({ open, onClose, onAdd }: PasteListDialogProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string>()
  const { names } = parseNameList(text)

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseNameList(text)
    if (parsed.names.length === 0) {
      setError('Escribe o pega al menos un nombre.')
      return
    }
    if (parsed.tooLong > 0) {
      setError(
        `Hay ${parsed.tooLong === 1 ? 'un nombre' : `${parsed.tooLong} nombres`} de más de ${MAX_PARTICIPANT_NAME} caracteres. Acórtalos.`,
      )
      return
    }
    onAdd(parsed.names)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
      onOpenChangeComplete={(isOpen) => {
        // Starts empty the next time.
        if (!isOpen) {
          setText('')
          setError(undefined)
        }
      }}
    >
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader className="pr-10">
            <DialogTitle className="text-xl leading-tight font-semibold">Pegar lista</DialogTitle>
            <DialogDescription className="text-base">
              Escribe o pega un nombre por línea. Las líneas vacías no se cuentan.
            </DialogDescription>
          </DialogHeader>

          <Field id="participant-list" label="Nombres" error={error}>
            <Textarea
              id="participant-list"
              rows={8}
              className="max-h-72"
              placeholder={'María Pérez\nJuan Soto\nAna Díaz'}
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                if (error) setError(undefined)
              }}
              {...errorProps('participant-list', error)}
            />
          </Field>

          <p role="status" className="text-sm text-muted-foreground">
            {names.length === 0
              ? 'Todavía no hay nombres.'
              : `Se agregarán ${names.length === 1 ? '1 nombre' : `${names.length} nombres`}.`}
          </p>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">Agregar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default RaffleParticipants
