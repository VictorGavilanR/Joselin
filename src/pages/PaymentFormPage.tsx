import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Controller, useForm, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import PriceInput from '../components/PriceInput.tsx'
import {
  OFFLINE_ERROR,
  PAYMENT_GONE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { Spinner } from '../components/Spinner.tsx'
import { isIncompleteDate } from '../lib/date.ts'
import type { FormHandle } from '../lib/leaveGuard.ts'
import {
  INCOMPLETE_DATE_ERROR,
  MAX_REMINDER_NOTE,
  MAX_TOTAL,
  paymentReminderSchema,
  type PaymentReminderFormData,
  type PaymentReminderFormValues,
} from '../lib/reminderSchema.ts'
import { PAYMENT_BRANDS } from '../lib/reminderStatus.ts'
import { createPaymentReminder, updatePaymentReminder } from '../services/reminders.ts'
import type { PaymentReminder } from '../types/reminder.ts'

const REJECTED_ERROR = 'No se pudo guardar el pago. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de pagos antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save-payment'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = ['brand', 'total', 'due_date', 'note'] as const

function focusFirstError(errors: FieldErrors<PaymentReminderFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(firstInvalid)?.focus()
}

interface PaymentFormPageProps {
  ref: Ref<FormHandle>
  /** `null` creates a new payment reminder. */
  payment: PaymentReminder | null
  onSaved: () => void
  onCancel: () => void
}

function PaymentFormPage({ ref, payment, onSaved, onCancel }: PaymentFormPageProps) {
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<PaymentReminderFormValues, unknown, PaymentReminderFormData>({
    resolver: zodResolver(paymentReminderSchema),
    defaultValues: {
      brand: payment?.brand ?? '',
      total: payment ? String(payment.total) : '',
      due_date: payment?.due_date ?? '',
      note: payment?.note ?? '',
    },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)
  // Once the payment is saved, closing the form loses nothing.
  const isSaved = useRef(false)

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
  function handleInvalid(invalid: FieldErrors<PaymentReminderFormValues>) {
    if (isIncompleteDate('due_date')) setError('due_date', { message: INCOMPLETE_DATE_ERROR })
    focusFirstError(invalid)
  }

  async function save(fields: PaymentReminderFormData) {
    if (isSubmitLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isSubmitLocked.current = true
    setIsSaving(true)

    try {
      const result = payment
        ? await updatePaymentReminder(payment.id, fields)
        : await createPaymentReminder(fields)

      if (result === 'saved') {
        toast.dismiss(UNCONFIRMED_TOAST_ID)
        toast.success('Pago guardado')
        isSaved.current = true
        onSaved()
      } else if (result === 'not-found') {
        // Deleted elsewhere: there is nothing left to edit.
        toast.error(PAYMENT_GONE_ERROR)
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
      <PageHeader
        title={payment ? 'Editar pago' : 'Nuevo pago'}
        detail="Un pago que debes hacer a la marca por un pedido."
      />

      <OfflineNotice />

      <Card className="@container">
        <CardContent>
          <form onSubmit={(event) => handleSubmit(save, handleInvalid)(event)} noValidate>
            <fieldset
              disabled={isSaving}
              className="grid min-w-0 grid-cols-1 items-start gap-5 @md:grid-cols-2"
            >
              <Field id="brand" label="Marca" error={errors.brand?.message}>
                <NativeSelect
                  id="brand"
                  className="w-full"
                  required
                  {...register('brand')}
                  {...errorProps('brand', errors.brand?.message)}
                >
                  <NativeSelectOption value="">Seleccionar marca</NativeSelectOption>
                  {PAYMENT_BRANDS.map((brand) => (
                    <NativeSelectOption key={brand.value} value={brand.value}>
                      {brand.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>

              <Field id="total" label="Total" error={errors.total?.message}>
                <Controller
                  control={control}
                  name="total"
                  render={({ field }) => (
                    <PriceInput
                      {...field}
                      id="total"
                      required
                      max={MAX_TOTAL}
                      placeholder="Ej. 120.000"
                      {...errorProps('total', errors.total?.message)}
                    />
                  )}
                />
              </Field>

              <Field id="due_date" label="Fecha de pago" error={errors.due_date?.message}>
                <Input
                  id="due_date"
                  type="date"
                  required
                  {...register('due_date')}
                  {...errorProps('due_date', errors.due_date?.message)}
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
                  placeholder="Ej. Pedido N° 12345"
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

export default PaymentFormPage
