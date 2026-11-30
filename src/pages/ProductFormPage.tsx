import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import DeactivateProduct from '../components/DeactivateProduct.tsx'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import QuantityInput from '../components/QuantityInput.tsx'
import { OFFLINE_ERROR, showUnconfirmedError } from '../components/saveFeedback.ts'
import { LoadingStatus, Spinner } from '../components/Spinner.tsx'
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
const DEACTIVATE_UNSAVED_ERROR =
  'Tienes cambios sin guardar. Guárdalos o sal sin guardarlos antes de desactivar el producto.'
const DEACTIVATE_BUSY_ERROR = 'Espera a que termine de guardarse antes de desactivar.'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = [
  'name',
  'brand_id',
  'sale_price',
  'purchase_price',
  'min_stock',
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
      min_stock: product?.min_stock == null ? '' : String(product.min_stock),
      stock_quantity: '',
      expiry_date: '',
      description: product?.description ?? '',
    },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  // Deactivating holds it too, so leaving is blocked the same way.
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

  // Deactivating closes the form, which would silently drop what was typed.
  function canDeactivate() {
    if (isSubmitLocked.current || stock.current.isSaving) {
      toast.error(DEACTIVATE_BUSY_ERROR)
      return false
    }
    if (hasUnsavedChanges()) {
      toast.error(DEACTIVATE_UNSAVED_ERROR)
      return false
    }
    return true
  }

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
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <PageHeader title={product ? 'Editar producto' : 'Nuevo producto'} />

      <OfflineNotice />

      {options.state.status === 'loading' && (
        <LoadingStatus label="Cargando formulario…" className="gap-4">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-16" />
          ))}
        </LoadingStatus>
      )}

      {options.state.status === 'error' && (
        <LoadError
          message="No se pudieron cargar las marcas y categorías."
          onRetry={options.retry}
        />
      )}

      {options.state.status === 'ready' && (
        <Card className="@container">
          <CardContent>
            <form
              onSubmit={(event) => handleSubmit(save, focusFirstError)(event)}
              noValidate
            >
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
                    {...register('name')}
                    {...errorProps('name', errors.name?.message)}
                  />
                </Field>

                <Field id="brand_id" label="Marca" error={errors.brand_id?.message}>
                  <NativeSelect
                    id="brand_id"
                    className="w-full"
                    required
                    {...register('brand_id')}
                    {...errorProps('brand_id', errors.brand_id?.message)}
                  >
                    <NativeSelectOption value="">Elige una marca</NativeSelectOption>
                    {options.state.data.brands.map((brand) => (
                      <NativeSelectOption key={brand.id} value={brand.id}>
                        {brand.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>

                <Field id="category_id" label="Categoría (opcional)">
                  <NativeSelect id="category_id" className="w-full" {...register('category_id')}>
                    <NativeSelectOption value="">Sin categoría</NativeSelectOption>
                    {options.state.data.categories.map((category) => (
                      <NativeSelectOption key={category.id} value={category.id}>
                        {category.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>

                <Field
                  id="sale_price"
                  label="Precio de venta"
                  error={errors.sale_price?.message}
                >
                  <Controller
                    control={control}
                    name="sale_price"
                    render={({ field }) => (
                      <Input
                        id="sale_price"
                        inputMode="numeric"
                        required
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={formatPriceInput(field.value)}
                        onChange={(event) => field.onChange(toPriceDigits(event.target.value))}
                        placeholder="$0"
                        {...errorProps('sale_price', errors.sale_price?.message)}
                      />
                    )}
                  />
                </Field>

                <Field
                  id="purchase_price"
                  label="Precio de compra (opcional)"
                  error={errors.purchase_price?.message}
                >
                  <Controller
                    control={control}
                    name="purchase_price"
                    render={({ field }) => (
                      <Input
                        id="purchase_price"
                        inputMode="numeric"
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={formatPriceInput(field.value)}
                        onChange={(event) => field.onChange(toPriceDigits(event.target.value))}
                        placeholder="$0"
                        {...errorProps('purchase_price', errors.purchase_price?.message)}
                      />
                    )}
                  />
                </Field>

                <Field
                  id="min_stock"
                  label="Stock mínimo (opcional)"
                  error={errors.min_stock?.message}
                  className="@md:col-span-2"
                >
                  <Controller
                    control={control}
                    name="min_stock"
                    render={({ field }) => (
                      <QuantityInput
                        {...field}
                        id="min_stock"
                        placeholder="Sin aviso"
                        {...errorProps('min_stock', errors.min_stock?.message)}
                        aria-describedby={
                          errors.min_stock ? 'min_stock-error min_stock-hint' : 'min_stock-hint'
                        }
                      />
                    )}
                  />
                  <p id="min_stock-hint" className="text-sm text-muted-foreground">
                    Te avisamos cuando queden esta cantidad o menos.
                  </p>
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
                      <Input
                        id="expiry_date"
                        type="date"
                        {...register('expiry_date')}
                        {...errorProps('expiry_date', errors.expiry_date?.message)}
                      />
                    </Field>
                  </>
                )}

                <Field
                  id="description"
                  label="Descripción (opcional)"
                  className="@md:col-span-2"
                >
                  <Textarea id="description" rows={3} {...register('description')} />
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
      )}

      {product && (
        <StockBatches
          productId={product.id}
          onStatusChange={setStockStatus}
          onStockChanged={onStockChanged}
        />
      )}

      {product && (
        <DeactivateProduct
          product={product}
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

      <Button
        variant="outline"
        onClick={onCancel}
        disabled={isSaving}
        className="sm:self-start"
      >
        <ArrowLeft aria-hidden="true" />
        Volver
      </Button>
    </div>
  )
}

export default ProductFormPage
