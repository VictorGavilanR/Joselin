import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Textarea } from '@/components/ui/textarea'
import CustomerAccount from '../components/CustomerAccount.tsx'
import { CUSTOMER_DEACTIVATION } from '../components/deactivation.ts'
import DeactivateSection from '../components/DeactivateSection.tsx'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import {
  CUSTOMER_GONE_ERROR,
  OFFLINE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { Spinner } from '../components/Spinner.tsx'
import {
  customerSchema,
  MAX_ADDRESS,
  MAX_NAME,
  MAX_NOTE,
  PHONE_DIGITS,
  PHONE_PREFIX,
  phoneDigits,
  type CustomerFormData,
  type CustomerFormValues,
} from '../lib/customerSchema.ts'
import type { FormHandle } from '../lib/leaveGuard.ts'
import { createCustomer, updateCustomer } from '../services/customers.ts'
import type { Customer } from '../types/customer.ts'

const REJECTED_ERROR = 'No se pudo guardar el cliente. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de clientes antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save-customer'
const DEACTIVATE_UNSAVED_ERROR =
  'Tienes cambios sin guardar. Guárdalos o sal sin guardarlos antes de desactivar al cliente.'
const DEACTIVATE_BUSY_ERROR = 'Espera a que termine de guardarse antes de desactivar.'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = ['name', 'phone', 'address', 'note'] as const

function focusFirstError(errors: FieldErrors<CustomerFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(firstInvalid)?.focus()
}

interface CustomerFormPageProps {
  ref: Ref<FormHandle>
  /** `null` creates a new customer. */
  customer: Customer | null
  onSaved: () => void
  onCancel: () => void
}

function CustomerFormPage({ ref, customer, onSaved, onCancel }: CustomerFormPageProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<CustomerFormValues, unknown, CustomerFormData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer?.name ?? '',
      phone: phoneDigits(customer?.phone ?? null),
      address: customer?.address ?? '',
      note: customer?.note ?? '',
    },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const phoneField = register('phone')
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  // Deactivating holds it too, so leaving is blocked the same way.
  const isSubmitLocked = useRef(false)
  // Once the customer is saved, closing the form loses nothing.
  const isSaved = useRef(false)
  // Something typed in "Registrar abono", which is saved apart.
  const isPaymentDirty = useRef(false)

  const setPaymentDirty = useCallback((dirty: boolean) => {
    isPaymentDirty.current = dirty
  }, [])

  const hasUnsavedChanges = useCallback(() => isDirty || isPaymentDirty.current, [isDirty])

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

  // Deactivating closes the form, which would silently drop what was typed.
  function canDeactivate() {
    if (isSubmitLocked.current) {
      toast.error(DEACTIVATE_BUSY_ERROR)
      return false
    }
    if (hasUnsavedChanges()) {
      toast.error(DEACTIVATE_UNSAVED_ERROR)
      return false
    }
    return true
  }

  async function save(fields: CustomerFormData) {
    if (isSubmitLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isSubmitLocked.current = true
    setIsSaving(true)

    try {
      const result = customer
        ? await updateCustomer(customer.id, fields)
        : await createCustomer(fields)

      if (result === 'saved') {
        toast.dismiss(UNCONFIRMED_TOAST_ID)
        toast.success('Cliente guardado')
        isSaved.current = true
        onSaved()
      } else if (result === 'not-found') {
        // Gone elsewhere: there is nothing left to edit. Closing returns to
        // the list, which is reloaded.
        toast.error(CUSTOMER_GONE_ERROR)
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
      <PageHeader title={customer ? 'Editar cliente' : 'Nuevo cliente'} />

      <OfflineNotice />

      <Card className="@container">
        <CardContent>
          <form onSubmit={(event) => handleSubmit(save, focusFirstError)(event)} noValidate>
            <fieldset
              disabled={isSaving}
              className="grid min-w-0 grid-cols-1 items-start gap-5 @md:grid-cols-2"
            >
              <Field
                id="name"
                label="Nombre"
                error={errors.name?.message}
                className="@md:col-span-2"
              >
                <Input
                  id="name"
                  required
                  autoComplete="off"
                  maxLength={MAX_NAME}
                  {...register('name')}
                  {...errorProps('name', errors.name?.message)}
                />
              </Field>

              <Field id="phone" label="Teléfono (opcional)" error={errors.phone?.message}>
                <InputGroup>
                  <InputGroupAddon align="inline-start" className="pl-3 text-foreground">
                    {PHONE_PREFIX}
                  </InputGroupAddon>
                  <InputGroupInput
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={PHONE_DIGITS}
                    placeholder="12345678"
                    {...phoneField}
                    // Only digits: anything else is dropped as it is typed or pasted.
                    onChange={(event) => {
                      event.target.value = event.target.value
                        .replace(/\D/g, '')
                        .slice(0, PHONE_DIGITS)
                      return phoneField.onChange(event)
                    }}
                    {...errorProps('phone', errors.phone?.message)}
                  />
                </InputGroup>
              </Field>

              <Field id="address" label="Dirección (opcional)" error={errors.address?.message}>
                <Input
                  id="address"
                  autoComplete="off"
                  maxLength={MAX_ADDRESS}
                  {...register('address')}
                  {...errorProps('address', errors.address?.message)}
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
                  maxLength={MAX_NOTE}
                  placeholder="Por ejemplo: prefiere que le escriban por WhatsApp"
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

      {customer && (
        <CustomerAccount
          customerId={customer.id}
          disabled={isSaving}
          onSavingChange={(saving) => {
            isSubmitLocked.current = saving
          }}
          onDirtyChange={setPaymentDirty}
          onCustomerGone={() => {
            // Nothing is left to edit; the list it returns to is reloaded.
            isSaved.current = true
            onSaved()
          }}
        />
      )}

      {customer && (
        <DeactivateSection
          subject={CUSTOMER_DEACTIVATION}
          item={customer}
          disabled={isSaving}
          canDeactivate={canDeactivate}
          onSavingChange={(saving) => {
            isSubmitLocked.current = saving
          }}
          onDeactivated={() => {
            isSaved.current = true
            onSaved()
          }}
        />
      )}

      <Button variant="outline" onClick={onCancel} disabled={isSaving} className="sm:self-start">
        <ArrowLeft aria-hidden="true" />
        Volver
      </Button>
    </div>
  )
}

export default CustomerFormPage
