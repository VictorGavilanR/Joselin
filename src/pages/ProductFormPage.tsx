import { zodResolver } from '@hookform/resolvers/zod'
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import { Controller, useForm, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/classNames.ts'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import QuantityInput from '../components/QuantityInput.tsx'
import { OFFLINE_ERROR, showUnconfirmedError } from '../components/saveFeedback.ts'
import StockBatches, { type StockStatus } from '../components/StockBatches.tsx'
import { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { isIncompleteDate } from '../lib/date.ts'
import {
  MAX_PRICE,
  productSchema,
  type ProductFormData,
  type ProductFormValues,
} from '../lib/productSchema.ts'
import { createProduct, listFormOptions, updateProduct } from '../services/products.ts'
import type { Product } from '../types/product.ts'

const REJECTED_ERROR =
  'No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save'
const PENDING_STOCK_ERROR =
  'Tienes un cambio de stock sin guardar. Guárdalo o descártalo antes de guardar el producto.'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = [
  'name',
  'brand_id',
  'sale_price',
  'purchase_price',
  'stock_quantity',
  'expiry_date',
] as const

function focusFirstError(errors: FieldErrors<ProductFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(firstInvalid)?.focus()
}

/** Shows the stored digits as CLP, e.g. "1990" as "$1.990". */
function formatPriceInput(digits: string) {
  return digits ? formatCLP(Number(digits)) : ''
}

/** Keeps only the whole-peso digits of what was typed or pasted. */
function toPriceDigits(value: string) {
  const [pesos] = value.split(',')
  const digits = pesos.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  return digits.slice(0, String(MAX_PRICE).length)
}

/** What leaving the form would do: interrupt a save, lose changes or nothing. */
export type LeaveStatus = 'saving' | 'unsaved' | 'clean'

export interface ProductFormHandle {
  getLeaveStatus: () => LeaveStatus
}

/** A half-typed date reports an empty value, so the forms do not see it. */
function hasHalfTypedDate() {
  return [...document.querySelectorAll<HTMLInputElement>('input[type="date"]')].some(
    (input) => input.validity.badInput,
  )
}

interface ProductFormPageProps {
  ref: Ref<ProductFormHandle>
  /** `null` creates a new product. */
  product: Product | null
  onSaved: () => void
  onCancel: () => void
  onStockChanged: () => void
}

function ProductFormPage({
  ref,
  product,
  onSaved,
  onCancel,
  onStockChanged,
}: ProductFormPageProps) {
  const options = useLoad(listFormOptions)

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProductFormValues, unknown, ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name ?? '',
      brand_id: product?.brand_id ?? '',
      category_id: product?.category_id ?? '',
      sale_price: product ? String(product.sale_price) : '',
      purchase_price: product ? String(product.purchase_price) : '',
      stock_quantity: '',
      expiry_date: '',
      description: product?.description ?? '',
    },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)
  // Once the product is saved, closing the form loses nothing.
  const isSaved = useRef(false)

  // A ref: it is only read in event handlers.
  const stock = useRef<StockStatus>({
    isSaving: false,
    hasChanges: false,
    hasPending: false,
  })
  const setStockStatus = useCallback((status: StockStatus) => {
    stock.current = status
  }, [])

  const hasUnsavedChanges = useCallback(
    () => isDirty || stock.current.hasChanges || hasHalfTypedDate(),
    [isDirty],
  )

  useImperativeHandle(
    ref,
    () => ({
      getLeaveStatus() {
        if (isSaved.current) return 'clean'
        if (isSubmitLocked.current || stock.current.isSaving) return 'saving'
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

  async function save({ stock_quantity, expiry_date, ...data }: ProductFormData) {
    if (isSubmitLocked.current) return

    // Saving closes the form, which would silently drop the stock change.
    if (stock.current.hasPending) {
      toast.error(PENDING_STOCK_ERROR)
      return
    }

    if (isIncompleteDate('expiry_date')) {
      toast.error('La fecha está incompleta. Complétala o bórrala.')
      return
    }

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    const fields = {
      ...data,
      category_id: data.category_id || null,
      description: data.description || null,
    }

    isSubmitLocked.current = true
    setIsSaving(true)

    try {
      const result = product
        ? await updateProduct(product.id, fields)
        : await createProduct(fields, {
            quantity: stock_quantity,
            expiry_date: expiry_date || null,
          })

      if (result === 'saved') {
        toast.dismiss(UNCONFIRMED_TOAST_ID)
        toast.success('Producto guardado')
        isSaved.current = true
        onSaved()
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
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-primary">
        {product ? 'Editar producto' : 'Nuevo producto'}
      </h1>

      <OfflineNotice />

      {options.state.status === 'loading' && <p role="status">Cargando formulario…</p>}

      {options.state.status === 'error' && (
        <LoadError
          message="No se pudieron cargar las marcas y categorías."
          onRetry={options.retry}
        />
      )}

      {options.state.status === 'ready' && (
        <form
          onSubmit={(event) => handleSubmit(save, focusFirstError)(event)}
          noValidate
        >
          <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-4">
            <Field id="name" label="Nombre" error={errors.name?.message}>
              <input
                id="name"
                required
                className={inputClass}
                {...register('name')}
                {...errorProps('name', errors.name?.message)}
              />
            </Field>

            <Field id="brand_id" label="Marca" error={errors.brand_id?.message}>
              <select
                id="brand_id"
                required
                className={inputClass}
                {...register('brand_id')}
                {...errorProps('brand_id', errors.brand_id?.message)}
              >
                <option value="">Elige una marca</option>
                {options.state.data.brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="category_id" label="Categoría (opcional)">
              <select id="category_id" className={inputClass} {...register('category_id')}>
                <option value="">Sin categoría</option>
                {options.state.data.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="sale_price" label="Precio de venta" error={errors.sale_price?.message}>
              <Controller
                control={control}
                name="sale_price"
                render={({ field }) => (
                  <input
                    id="sale_price"
                    inputMode="numeric"
                    required
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={formatPriceInput(field.value)}
                    onChange={(event) => field.onChange(toPriceDigits(event.target.value))}
                    placeholder="$0"
                    className={inputClass}
                    {...errorProps('sale_price', errors.sale_price?.message)}
                  />
                )}
              />
            </Field>

            <Field id="purchase_price" label="Precio de compra (opcional)" error={errors.purchase_price?.message}>
              <Controller
                control={control}
                name="purchase_price"
                render={({ field }) => (
                  <input
                    id="purchase_price"
                    inputMode="numeric"
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={formatPriceInput(field.value)}
                    onChange={(event) => field.onChange(toPriceDigits(event.target.value))}
                    placeholder="$0"
                    className={inputClass}
                    {...errorProps('purchase_price', errors.purchase_price?.message)}
                  />
                )}
              />
            </Field>

            {!product && (
              <>
                <Field
                  id="stock_quantity"
                  label="Cantidad"
                  error={errors.stock_quantity?.message}
                >
                  <Controller
                    control={control}
                    name="stock_quantity"
                    render={({ field }) => (
                      <QuantityInput
                        {...field}
                        id="stock_quantity"
                        placeholder="Si la dejas vacía se guarda 0"
                        {...errorProps('stock_quantity', errors.stock_quantity?.message)}
                      />
                    )}
                  />
                </Field>

                <Field
                  id="expiry_date"
                  label="Fecha de vencimiento (opcional)"
                  error={errors.expiry_date?.message}
                >
                  <input
                    id="expiry_date"
                    type="date"
                    className={inputClass}
                    {...register('expiry_date')}
                    {...errorProps('expiry_date', errors.expiry_date?.message)}
                  />
                </Field>
              </>
            )}

            <Field id="description" label="Descripción (opcional)">
              <textarea
                id="description"
                rows={3}
                className={`${inputClass} h-auto! py-2`}
                {...register('description')}
              />
            </Field>

            <button type="submit" className={primaryButtonClass}>
              {isSaving ? 'Guardando…' : 'Guardar'}
            </button>
          </fieldset>
        </form>
      )}

      {product && (
        <StockBatches
          productId={product.id}
          onStatusChange={setStockStatus}
          onStockChanged={onStockChanged}
        />
      )}

      <button
        type="button"
        onClick={onCancel}
        disabled={isSaving}
        className={secondaryButtonClass}
      >
        Volver
      </button>
    </div>
  )
}

export default ProductFormPage
