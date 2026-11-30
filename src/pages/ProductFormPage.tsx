import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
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
import { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import {
  MAX_PRICE,
  productSchema,
  type ProductFormData,
  type ProductFormValues,
} from '../lib/productSchema.ts'
import { createProduct, listFormOptions, updateProduct } from '../services/products.ts'
import type { Product } from '../types/product.ts'

const OFFLINE_ERROR =
  'No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo.'
const REJECTED_ERROR =
  'No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = [
  'name',
  'brand_id',
  'sale_price',
  'purchase_price',
  'stock_quantity',
] as const

function focusFirstError(errors: FieldErrors<ProductFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(firstInvalid)?.focus()
}

/** Stays until dismissed: the user has to check whether the product was saved. */
function showUnconfirmedError() {
  toast.error(UNCONFIRMED_ERROR, {
    id: UNCONFIRMED_TOAST_ID,
    duration: Infinity,
    action: { label: 'Entendido', onClick: () => {} },
  })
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

interface ProductFormPageProps {
  /** `null` creates a new product. */
  product: Product | null
  onSaved: () => void
  onCancel: () => void
}

function ProductFormPage({ product, onSaved, onCancel }: ProductFormPageProps) {
  const options = useLoad(listFormOptions)

  const {
    control,
    register,
    resetField,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormValues, unknown, ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name ?? '',
      brand_id: product?.brand_id ?? '',
      category_id: product?.category_id ?? '',
      sale_price: product ? String(product.sale_price) : '',
      purchase_price: product ? String(product.purchase_price) : '',
      stock_quantity: product ? String(product.stock_quantity) : '',
      description: product?.description ?? '',
    },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const [isCorrectingStock, setIsCorrectingStock] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)

  const isQuantityEditable = !product || isCorrectingStock

  function toggleStockCorrection() {
    // Cancelling restores the stored quantity.
    if (isCorrectingStock) resetField('stock_quantity')
    setIsCorrectingStock(!isCorrectingStock)
  }

  async function save({ stock_quantity, ...data }: ProductFormData) {
    if (isSubmitLocked.current) return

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
        ? await updateProduct(
            product.id,
            isCorrectingStock ? { ...fields, stock_quantity } : fields,
          )
        : await createProduct({ ...fields, stock_quantity })

      if (result === 'saved') {
        toast.dismiss(UNCONFIRMED_TOAST_ID)
        toast.success('Producto guardado')
        onSaved()
      } else if (result === 'rejected') {
        toast.error(REJECTED_ERROR)
      } else {
        showUnconfirmedError()
      }
    } catch {
      showUnconfirmedError()
    } finally {
      isSubmitLocked.current = false
      setIsSaving(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-4 p-4">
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

            <Field
              id="stock_quantity"
              label="Cantidad"
              error={errors.stock_quantity?.message}
            >
              <input
                id="stock_quantity"
                inputMode="numeric"
                placeholder="Si la dejas vacía se guarda 0"
                readOnly={!isQuantityEditable}
                className={inputClass}
                {...register('stock_quantity')}
                {...errorProps('stock_quantity', errors.stock_quantity?.message)}
              />
              {product && (
                <button
                  type="button"
                  onClick={toggleStockCorrection}
                  className={secondaryButtonClass}
                >
                  {isCorrectingStock ? 'Cancelar corrección' : 'Corregir stock'}
                </button>
              )}
            </Field>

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

      <button
        type="button"
        onClick={onCancel}
        disabled={isSaving}
        className={secondaryButtonClass}
      >
        Volver
      </button>
    </main>
  )
}

export default ProductFormPage
