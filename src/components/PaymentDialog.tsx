import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Controller, useForm, type FieldErrors } from 'react-hook-form'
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
import { Textarea } from '@/components/ui/textarea'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { formatCLP } from '../lib/currency.ts'
import { isIncompleteDate, todayISO } from '../lib/date.ts'
import {
  amountAboveBalanceError,
  MAX_PAYMENT_NOTE,
  MIN_PAID_ON,
  PAID_ON_ERROR,
  paymentSchema,
  type PaymentFormValues,
} from '../lib/paymentSchema.ts'
import { recordPayment, type RecordPaymentResult } from '../services/payments.ts'
import { MAX_PRICE } from '../lib/saleSchema.ts'
import type { NewPayment } from '../types/sale.ts'
import ChoiceGroup from './ChoiceGroup.tsx'
import { errorProps } from './errorProps.ts'
import Field from './Field.tsx'
import PriceInput from './PriceInput.tsx'
import {
  CUSTOMER_GONE_ERROR,
  OFFLINE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from './saveFeedback.ts'
import { Spinner } from './Spinner.tsx'

const METHOD_OPTIONS = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'transferencia', label: 'Transferencia' },
] as const

const UNCONFIRMED_TOAST_ID = 'unconfirmed-record-payment'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se registró el abono. Revisa la cuenta del cliente antes de intentarlo de nuevo.'
const REJECTED_ERROR = 'No se pudo registrar el abono. Revisa los datos e inténtalo de nuevo.'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = ['amount', 'method', 'paid_on', 'note'] as const
const FIELD_IDS: Record<(typeof FIELD_ORDER)[number], string> = {
  amount: 'payment-amount',
  method: 'payment-method-efectivo',
  paid_on: 'payment-paid-on',
  note: 'payment-note',
}

function focusFirstError(errors: FieldErrors<PaymentFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(FIELD_IDS[firstInvalid])?.focus()
}

const emptyValues = (): PaymentFormValues => ({
  amount: '',
  method: '',
  paid_on: todayISO(),
  note: '',
})

interface PaymentDialogProps {
  open: boolean
  onClose: () => void
  customerId: string
  /** What the customer owes now; 0 refuses any amount. */
  balance: number
  /** Reports the write synchronously, before and after it. */
  onSavingChange: (isSaving: boolean) => void
  /** Reports whether something was typed; `false` again on closing. */
  onDirtyChange: (isDirty: boolean) => void
  /**
   * After a write that changed, or may have changed, the account, or a
   * refusal that means the account loaded on screen is out of date.
   */
  onAccountChanged: () => void
  /** The customer no longer exists. */
  onCustomerGone: () => void
}

/** "Registrar abono": a payment towards the customer's balance. */
function PaymentDialog({
  open,
  onClose,
  customerId,
  balance,
  onSavingChange,
  onDirtyChange,
  onAccountChanged,
  onCustomerGone,
}: PaymentDialogProps) {
  const isOnline = useOnlineStatus()
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const resolver = useMemo(
    () => zodResolver(paymentSchema(customerId, balance)),
    [customerId, balance],
  )
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isDirty },
  } = useForm<PaymentFormValues, unknown, NewPayment>({
    resolver,
    defaultValues: emptyValues(),
    reValidateMode: 'onChange',
    shouldFocusError: false,
  })

  // Starts afresh each time it opens, dated today.
  useEffect(() => {
    if (open) reset(emptyValues())
  }, [open, reset])

  useEffect(() => {
    onDirtyChange(open && isDirty)
  }, [open, isDirty, onDirtyChange])

  function close() {
    if (!isLocked.current) onClose()
  }

  async function submit(payment: NewPayment) {
    if (isLocked.current || !open) return
    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    onSavingChange(true)
    setIsSaving(true)

    let result: RecordPaymentResult
    try {
      result = await recordPayment(payment)
    } catch {
      result = { status: 'unconfirmed' }
    }

    isLocked.current = false
    onSavingChange(false)
    setIsSaving(false)

    if (result.status === 'saved') {
      toast.dismiss(UNCONFIRMED_TOAST_ID)
      toast.success('Abono registrado')
      onClose()
      onAccountChanged()
      return
    }

    if (result.status === 'unconfirmed') {
      onClose()
      showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_ERROR)
      onAccountChanged()
      return
    }

    switch (result.reason) {
      case 'amount_above_balance':
        // Someone else recorded a payment or the debt changed: show what is
        // owed now.
        setError('amount', {
          message:
            result.balance === undefined || result.balance <= 0
              ? 'El cliente ya no debe nada. Actualizamos la cuenta.'
              : amountAboveBalanceError(result.balance),
        })
        document.getElementById(FIELD_IDS.amount)?.focus()
        onAccountChanged()
        return
      case 'invalid_amount':
        setError('amount', { message: 'Escribe un monto mayor que $0.' })
        document.getElementById(FIELD_IDS.amount)?.focus()
        return
      case 'payment_method_required':
        setError('method', { message: 'Indica cómo pagó.' })
        document.getElementById(FIELD_IDS.method)?.focus()
        return
      case 'invalid_paid_on':
        setError('paid_on', { message: PAID_ON_ERROR })
        document.getElementById(FIELD_IDS.paid_on)?.focus()
        return
      case 'invalid_note':
        setError('note', { message: `Usa ${MAX_PAYMENT_NOTE} caracteres o menos.` })
        document.getElementById(FIELD_IDS.note)?.focus()
        return
      case 'customer_not_found':
        onClose()
        toast.error(CUSTOMER_GONE_ERROR)
        onCustomerGone()
        return
      case 'no-session':
        toast.error(SESSION_ENDED_ERROR)
        return
      default:
        toast.error(REJECTED_ERROR)
    }
  }

  const amountError = errors.amount?.message
  const paidOnError = errors.paid_on?.message
  const noteError = errors.note?.message

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Stays open while saving.
        if (!nextOpen) close()
      }}
    >
      <DialogContent>
        <form
          noValidate
          onSubmit={(event) => {
            // Opened from a page that has its own form.
            event.stopPropagation()
            // A half-typed date reads as empty; say so instead of "elige".
            if (isIncompleteDate(FIELD_IDS.paid_on)) {
              event.preventDefault()
              setError('paid_on', { message: PAID_ON_ERROR })
              document.getElementById(FIELD_IDS.paid_on)?.focus()
              return
            }
            handleSubmit(submit, focusFirstError)(event)
          }}
          className="flex flex-col gap-5"
        >
          <DialogHeader className="pr-10">
            <DialogTitle className="text-xl leading-tight font-semibold">
              Registrar abono
            </DialogTitle>
            <DialogDescription className="text-base">
              Se descuenta de lo que debe el cliente.
            </DialogDescription>
          </DialogHeader>

          <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-5">
            <Field id={FIELD_IDS.amount} label="Monto" error={amountError}>
              <p id="payment-amount-hint" className="-mt-0.5 text-sm text-muted-foreground tabular-nums">
                Debe {formatCLP(balance)}
              </p>
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="amount"
                  render={({ field }) => (
                    <PriceInput
                      id={FIELD_IDS.amount}
                      ref={field.ref}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      max={MAX_PRICE}
                      autoComplete="off"
                      required
                      className="min-w-0 flex-1"
                      {...errorProps(FIELD_IDS.amount, amountError)}
                      aria-describedby={
                        amountError
                          ? `payment-amount-hint ${FIELD_IDS.amount}-error`
                          : 'payment-amount-hint'
                      }
                    />
                  )}
                />
                <Button
                  variant="outline"
                  className="shrink-0"
                  onClick={() =>
                    setValue('amount', String(balance), {
                      shouldDirty: true,
                      shouldValidate: Boolean(amountError),
                    })
                  }
                >
                  Pagar todo
                </Button>
              </div>
            </Field>

            <Controller
              control={control}
              name="method"
              render={({ field }) => (
                <ChoiceGroup
                  name="payment-method"
                  legend="¿Cómo pagó?"
                  options={METHOD_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.method?.message}
                />
              )}
            />

            <Field id={FIELD_IDS.paid_on} label="Fecha" error={paidOnError}>
              <Input
                id={FIELD_IDS.paid_on}
                type="date"
                min={MIN_PAID_ON}
                max={todayISO()}
                required
                {...register('paid_on')}
                {...errorProps(FIELD_IDS.paid_on, paidOnError)}
              />
            </Field>

            <Field id={FIELD_IDS.note} label="Nota (opcional)" error={noteError}>
              <Textarea
                id={FIELD_IDS.note}
                rows={2}
                maxLength={MAX_PAYMENT_NOTE}
                {...register('note')}
                {...errorProps(FIELD_IDS.note, noteError)}
              />
            </Field>
          </fieldset>

          {!isOnline && (
            <p role="status" className="text-sm font-medium text-destructive">
              Sin conexión. Conéctate para guardar.
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isOnline} focusableWhenDisabled>
              {isSaving && <Spinner />}
              {isSaving ? 'Guardando…' : 'Registrar abono'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default PaymentDialog
