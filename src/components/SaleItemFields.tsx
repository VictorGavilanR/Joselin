import { Layers, RotateCcw, TriangleAlert, X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Controller, type Control, type FieldErrors } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { formatCLP } from '../lib/currency.ts'
import { formatDate } from '../lib/date.ts'
import type { SaleBatch } from '../lib/saleBatches.ts'
import { MAX_PRICE, type SaleFormData, type SaleFormValues } from '../lib/saleSchema.ts'
import { MAX_UNIT_COST } from '../lib/stockSchema.ts'
import type { ProductWithNames } from '../types/product.ts'
import ChoiceGroup from './ChoiceGroup.tsx'
import { errorProps } from './errorProps.ts'
import Field from './Field.tsx'
import PriceInput from './PriceInput.tsx'
import QuantityInput from './QuantityInput.tsx'

const KIND_OPTIONS = [
  { value: 'stock', label: 'De stock' },
  { value: 'on_order', label: 'Por pedido' },
] as const

interface SaleItemFieldsProps {
  index: number
  control: Control<SaleFormValues, unknown, SaleFormData>
  errors: FieldErrors<SaleFormValues>
  product: Pick<ProductWithNames, 'name' | 'stock_quantity'> & {
    brand: { name: string }
  }
  kind: 'stock' | 'on_order'
  lineTotal: number
  /** Units of this product asked for in all its stock items, when above the stock. */
  shortage: number | null
  /** The product's batches with units, nearest expiry first. */
  batches: SaleBatch[]
  /** Units each batch still has for this item, after the other items of the sale. */
  batchesLeft: Map<string, number>
  /** Why the batch split cannot be saved, or null. */
  splitError: string | null
  /** The split was typed by the owner, so it is no longer prefilled. */
  splitEdited: boolean
  /** The owner typed in a batch input. */
  onSplitEdit: () => void
  /** Go back to the prefilled split. */
  onSplitReset: () => void
  onRemove: () => void
  disabled: boolean
}

/** "Vence el 15-01-2027" or "Sin vencimiento". */
function batchLabel(batch: SaleBatch) {
  return batch.expiry_date ? `Vence el ${formatDate(batch.expiry_date)}` : 'Sin vencimiento'
}

function unitsLabel(units: number) {
  const left = Math.max(units, 0)
  return `${left} disponible${left === 1 ? '' : 's'}`
}

/** One product of the sale: how it is sold, how many and at what price. */
function SaleItemFields({
  index,
  control,
  errors,
  product,
  kind,
  lineTotal,
  shortage,
  batches,
  batchesLeft,
  splitError,
  splitEdited,
  onSplitEdit,
  onSplitReset,
  onRemove,
  disabled,
}: SaleItemFieldsProps) {
  const id = (field: string) => `items-${index}-${field}`
  const itemErrors = errors.items?.[index]
  const quantityError = itemErrors?.quantity?.message
  const priceError = itemErrors?.unit_price?.message
  const costError = itemErrors?.unit_cost?.message
  const stock = product.stock_quantity

  return (
    <li
      style={{ '--stagger': Math.min(index, 6) } as CSSProperties}
      className="stagger @container/item flex animate-in flex-col gap-4 rounded-xl border bg-card p-4 duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-semibold wrap-anywhere">
            <span className="mr-1.5 font-normal text-muted-foreground tabular-nums">
              {index + 1}.
            </span>
            {product.name}
          </p>
          <p className="text-sm text-muted-foreground">
            {product.brand.name} · {stock > 0 ? `Disponible: ${stock}` : 'Sin stock'}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Quitar ${product.name}`}
          className="-mt-1 -mr-1 text-muted-foreground"
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 @md/item:grid-cols-2">
        <Controller
          control={control}
          name={`items.${index}.kind`}
          render={({ field }) => (
            <ChoiceGroup
              name={id('kind')}
              legend="¿Cómo se vende?"
              options={KIND_OPTIONS}
              value={field.value}
              onChange={field.onChange}
              disabled={disabled}
              className="@md/item:col-span-2"
            />
          )}
        />

        <Field id={id('quantity')} label="Cantidad" error={quantityError}>
          <Controller
            control={control}
            name={`items.${index}.quantity`}
            render={({ field }) => (
              <QuantityInput
                id={id('quantity')}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                autoComplete="off"
                {...errorProps(id('quantity'), quantityError)}
              />
            )}
          />
        </Field>

        <Field id={id('unit_price')} label="Precio de venta por unidad" error={priceError}>
          <Controller
            control={control}
            name={`items.${index}.unit_price`}
            render={({ field }) => (
              <PriceInput
                id={id('unit_price')}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                max={MAX_PRICE}
                autoComplete="off"
                {...errorProps(id('unit_price'), priceError)}
              />
            )}
          />
        </Field>

        {kind === 'on_order' && (
          <Field
            id={id('unit_cost')}
            label="Precio de compra por unidad (opcional)"
            error={costError}
            className="@md/item:col-span-2"
          >
            <Controller
              control={control}
              name={`items.${index}.unit_cost`}
              render={({ field }) => (
                <PriceInput
                  id={id('unit_cost')}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  max={MAX_UNIT_COST}
                  autoComplete="off"
                  {...errorProps(id('unit_cost'), costError)}
                />
              )}
            />
          </Field>
        )}
      </div>

      {kind === 'stock' && shortage !== null && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-lg border border-warning bg-warning/15 px-3 py-2 text-sm font-medium"
        >
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {stock === 0
            ? 'No hay stock de este producto. Véndelo por pedido o quítalo.'
            : `Pides ${shortage} y solo hay ${stock} en stock. Baja la cantidad o véndelo por pedido.`}
        </p>
      )}

      {kind === 'stock' && shortage === null && batches.length === 1 && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <Layers aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="font-medium">Lote:</span>
          <span>{batchLabel(batches[0])}</span>
          <span className="text-muted-foreground">
            · {unitsLabel(batchesLeft.get(batches[0].id) ?? 0)}
          </span>
        </p>
      )}

      {kind === 'stock' && shortage === null && batches.length > 1 && (
        <fieldset
          className="flex min-w-0 flex-col gap-3"
          aria-describedby={splitError ? id('batches-error') : id('batches-hint')}
        >
          <legend className="mb-1 text-sm leading-snug font-semibold">¿De qué lotes salen?</legend>
          <p id={id('batches-hint')} className="-mt-2 text-sm text-muted-foreground">
            {splitEdited
              ? 'Repartiste las unidades a mano.'
              : 'Se sacan primero de los que vencen antes. Puedes cambiarlo.'}
          </p>
          <ul className="flex flex-col divide-y rounded-lg border">
            {batches.map((batch, batchIndex) => {
              const inputId = id(`batches-${batchIndex}`)
              return (
                <li
                  key={batch.id}
                  className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-3 px-3 py-2"
                >
                  <label htmlFor={inputId} className="flex min-w-0 flex-col">
                    <span className="font-medium">{batchLabel(batch)}</span>
                    <span className="text-sm text-muted-foreground">
                      {unitsLabel(batchesLeft.get(batch.id) ?? 0)}
                    </span>
                  </label>
                  <Controller
                    control={control}
                    name={`items.${index}.batches.${batchIndex}.quantity`}
                    render={({ field }) => (
                      <QuantityInput
                        id={inputId}
                        ref={field.ref}
                        value={field.value}
                        onChange={(digits) => {
                          field.onChange(digits)
                          onSplitEdit()
                        }}
                        onBlur={field.onBlur}
                        autoComplete="off"
                        className="text-right tabular-nums"
                        aria-invalid={splitError ? true : undefined}
                      />
                    )}
                  />
                </li>
              )
            })}
          </ul>
          {splitError && (
            <p id={id('batches-error')} className="text-sm font-medium text-destructive">
              {splitError}
            </p>
          )}
          {splitEdited && (
            <Button
              variant="ghost"
              onClick={onSplitReset}
              disabled={disabled}
              className="-ml-3 self-start px-3"
            >
              <RotateCcw aria-hidden="true" />
              Repartir automáticamente
            </Button>
          )}
        </fieldset>
      )}

      <p className="flex items-baseline justify-between gap-3 border-t pt-3 text-sm text-muted-foreground">
        Total de este producto
        <span className="text-base font-semibold text-foreground tabular-nums">
          {formatCLP(lineTotal)}
        </span>
      </p>
    </li>
  )
}

export default SaleItemFields
