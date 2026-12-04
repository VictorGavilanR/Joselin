import type { ReactNode } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { isIncompleteDate } from '../lib/date.ts'
import { MAX_UNIT_COST, type BatchFormData, type BatchFormValues } from '../lib/stockSchema.ts'
import type { BatchStock } from '../types/product.ts'
import { errorProps } from './errorProps.ts'
import Field from './Field.tsx'
import PriceInput from './PriceInput.tsx'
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

/** Quantity, optional purchase price per unit and optional expiry date of one batch, with its own submit. */
function BatchForm({ idPrefix, form, disabled, onSubmit, children }: BatchFormProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = form
  const quantityId = `${idPrefix}-quantity`
  const dateId = `${idPrefix}-expiry_date`
  const costId = `${idPrefix}-unit_cost`

  function submit({ quantity, expiry_date, unit_cost }: BatchFormData) {
    if (isIncompleteDate(dateId)) {
      toast.error('La fecha está incompleta. Complétala o bórrala.')
      return
    }

    onSubmit({ quantity, expiry_date: expiry_date || null, unit_cost })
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
          id={costId}
          label="Costo de compra por unidad (opcional)"
          error={errors.unit_cost?.message}
        >
          <Controller
            control={control}
            name="unit_cost"
            render={({ field }) => (
              <PriceInput
                {...field}
                id={costId}
                max={MAX_UNIT_COST}
                placeholder="Ej. 6.500"
                {...errorProps(costId, errors.unit_cost?.message)}
              />
            )}
          />
        </Field>

        <Field
          id={dateId}
          label="Fecha de vencimiento (opcional)"
          error={errors.expiry_date?.message}
        >
          <Input
            id={dateId}
            type="date"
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
