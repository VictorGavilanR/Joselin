import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import {
  MEETING_GONE_ERROR,
  OFFLINE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { Spinner } from '../components/Spinner.tsx'
import { formatWeekdayDate, isIncompleteDate } from '../lib/date.ts'
import type { FormHandle } from '../lib/leaveGuard.ts'
import {
  INCOMPLETE_DATE_ERROR,
  MAX_REMINDER_NOTE,
  MAX_TITLE,
  meetingSchema,
  type MeetingFormData,
  type MeetingFormValues,
} from '../lib/reminderSchema.ts'
import { shortTime } from '../lib/reminderStatus.ts'
import { createMeeting, updateMeeting } from '../services/reminders.ts'
import type { Meeting } from '../types/reminder.ts'

const REJECTED_ERROR = 'No se pudo guardar la reunión. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de reuniones antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save-meeting'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = ['title', 'meeting_date', 'meeting_time', 'note'] as const

function focusFirstError(errors: FieldErrors<MeetingFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(firstInvalid)?.focus()
}

interface MeetingFormPageProps {
  ref: Ref<FormHandle>
  /** `null` creates a new meeting. */
  meeting: Meeting | null
  onSaved: () => void
  onCancel: () => void
}

function MeetingFormPage({ ref, meeting, onSaved, onCancel }: MeetingFormPageProps) {
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<MeetingFormValues, unknown, MeetingFormData>({
    resolver: zodResolver(meetingSchema),
    defaultValues: {
      title: meeting?.title ?? '',
      meeting_date: meeting?.meeting_date ?? '',
      meeting_time: meeting ? shortTime(meeting.meeting_time) : '',
      note: meeting?.note ?? '',
    },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)
  // Once the meeting is saved, closing the form loses nothing.
  const isSaved = useRef(false)
  const date = useWatch({ control, name: 'meeting_date' })

  const hasUnsavedChanges = useCallback(() => isDirty, [isDirty])

  useImperativeHandle(
    ref,
    () => ({
      getLeaveStatus() {
        if (isSaved.current) return 'clean'
        if (isSubmitLocked.current) return 'saving'
        return hasUnsavedChanges() ? 'unsaved' : 'clean'
      },
    }),
    [hasUnsavedChanges],
  )

  // Reloading or closing the page: the browser shows its own warning.
  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!isSaved.current && hasUnsavedChanges()) event.preventDefault()
    }

    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsavedChanges])

  // A half-typed date reads as empty: say so instead of "Elige la fecha".
  function handleInvalid(invalid: FieldErrors<MeetingFormValues>) {
    if (isIncompleteDate('meeting_date')) {
      setError('meeting_date', { message: INCOMPLETE_DATE_ERROR })
    }
    focusFirstError(invalid)
  }

  async function save(fields: MeetingFormData) {
    if (isSubmitLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isSubmitLocked.current = true
    setIsSaving(true)

    try {
      const result = meeting
        ? await updateMeeting(meeting.id, fields)
        : await createMeeting(fields)

      if (result === 'saved') {
        toast.dismiss(UNCONFIRMED_TOAST_ID)
        toast.success('Reunión guardada')
        isSaved.current = true
        onSaved()
      } else if (result === 'not-found') {
        // Deleted elsewhere: there is nothing left to edit.
        toast.error(MEETING_GONE_ERROR)
        isSaved.current = true
        onSaved()
      } else if (result === 'no-session') {
        toast.error(SESSION_ENDED_ERROR)
      } else if (result === 'rejected') {
        toast.error(REJECTED_ERROR)
      } else {
        showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_ERROR)
      }
    } catch {
      showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_ERROR)
    } finally {
      isSubmitLocked.current = false
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <PageHeader title={meeting ? 'Editar reunión' : 'Nueva reunión'} />

      <OfflineNotice />

      <Card className="@container">
        <CardContent>
          <form onSubmit={(event) => handleSubmit(save, handleInvalid)(event)} noValidate>
            <fieldset
              disabled={isSaving}
              className="grid min-w-0 grid-cols-1 items-start gap-5 @md:grid-cols-2"
            >
              <Field
                id="title"
                label="Título"
                error={errors.title?.message}
                className="@md:col-span-2"
              >
                <Input
                  id="title"
                  required
                  autoComplete="off"
                  maxLength={MAX_TITLE}
                  placeholder="Ej. Reunión de lanzamiento de campaña"
                  {...register('title')}
                  {...errorProps('title', errors.title?.message)}
                />
              </Field>

              <Field id="meeting_date" label="Fecha" error={errors.meeting_date?.message}>
                <Input
                  id="meeting_date"
                  type="date"
                  required
                  {...register('meeting_date')}
                  {...errorProps('meeting_date', errors.meeting_date?.message)}
                  aria-describedby={
                    errors.meeting_date ? 'meeting_date-error' : date ? 'meeting_date-day' : undefined
                  }
                />
                {/* The weekday, so a wrong day is easy to notice. */}
                {date && !errors.meeting_date && /^\d{4}-\d{2}-\d{2}$/.test(date) && (
                  <p id="meeting_date-day" className="text-sm text-muted-foreground first-letter:uppercase">
                    {formatWeekdayDate(date)}
                  </p>
                )}
              </Field>

              <Field id="meeting_time" label="Hora" error={errors.meeting_time?.message}>
                <Input
                  id="meeting_time"
                  type="time"
                  required
                  {...register('meeting_time')}
                  {...errorProps('meeting_time', errors.meeting_time?.message)}
                />
              </Field>

              <Field
                id="note"
                label="Nota (opcional)"
                error={errors.note?.message}
                className="@md:col-span-2"
              >
                <Textarea
                  id="note"
                  rows={3}
                  maxLength={MAX_REMINDER_NOTE}
                  placeholder="Ej. Llevar el catálogo nuevo"
                  {...register('note')}
                  {...errorProps('note', errors.note?.message)}
                />
              </Field>

              <Button
                type="submit"
                size="lg"
                className="@md:col-span-2 @md:justify-self-end"
              >
                {isSaving && <Spinner />}
                {isSaving ? 'Guardando…' : 'Guardar'}
              </Button>
            </fieldset>
          </form>
        </CardContent>
      </Card>

      <Button variant="outline" onClick={onCancel} disabled={isSaving} className="sm:self-start">
        <ArrowLeft aria-hidden="true" />
        Volver
      </Button>
    </div>
  )
}

export default MeetingFormPage
