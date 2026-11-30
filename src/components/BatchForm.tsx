import type { ReactNode } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { isIncompleteDate } from '../lib/date.ts'
import type { BatchFormData, BatchFormValues } from '../lib/stockSchema.ts'
import type { BatchStock } from '../types/product.ts'
import { inputClass } from './classNames.ts'
import { errorProps } from './errorProps.ts'
import Field from './Field.tsx'
import QuantityInput from './QuantityInput.tsx'

interface BatchFormProps {
  /** Keeps input ids unique between the forms on screen. */
  idPrefix: string
  form: UseFormReturn<BatchFormValues, unknown, BatchFormData>
  disabled: boolean
  onSubmit: (stock: BatchStock) => void
  /** Action buttons. */
  children: ReactNode
}

/** Quantity and optional expiry date of one batch, with its own submit. */
function BatchForm({ idPrefix, form, disabled, onSubmit, children }: BatchFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = form
  const quantityId = `${idPrefix}-quantity`
  const dateId = `${idPrefix}-expiry_date`

  function submit({ quantity, expiry_date }: BatchFormData) {
    if (isIncompleteDate(dateId)) {
      toast.error('La fecha está incompleta. Complétala o bórrala.')
      return
    }

    onSubmit({ quantity, expiry_date: expiry_date || null })
  }

  return (
    <form onSubmit={(event) => handleSubmit(submit)(event)} noValidate>
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-3">
        <Field id={quantityId} label="Cantidad" error={errors.quantity?.message}>
          <Controller
            control={control}
            name="quantity"
            render={({ field }) => (
              <QuantityInput
                {...field}
                id={quantityId}
                required
                {...errorProps(quantityId, errors.quantity?.message)}
              />
            )}
          />
        </Field>

        <Field
          id={dateId}
          label="Fecha de vencimiento (opcional)"
          error={errors.expiry_date?.message}
        >
          <input
            id={dateId}
            type="date"
            className={inputClass}
            {...register('expiry_date')}
            {...errorProps(dateId, errors.expiry_date?.message)}
          />
        </Field>

        {children}
      </fieldset>
    </form>
  )
}

export default BatchForm
