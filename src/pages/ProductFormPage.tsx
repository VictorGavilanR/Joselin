import { useRef, useState, type ReactNode, type SubmitEvent } from 'react'
import {
  errorBoxClass,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/classNames.ts'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { createProduct, listFormOptions, updateProduct } from '../services/products.ts'
import type { NewProduct, Product } from '../types/product.ts'

// Column limits: numeric(12, 2) for prices (whole CLP here) and integer for stock.
const MAX_PRICE = 9_999_999_999
const MAX_QUANTITY = 2_147_483_647

const OFFLINE_ERROR =
  'No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo.'
const REJECTED_ERROR =
  'No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'

type FieldName = 'name' | 'brand_id' | 'sale_price' | 'purchase_price' | 'stock_quantity'
type FieldErrors = Partial<Record<FieldName, string>>

/** Empty counts as 0. Returns `null` unless it is a whole number within range. */
function parseWholeNumber(value: string, max: number) {
  const text = value.trim()
  if (!/^\d*$/.test(text)) return null

  const number = Number(text)
  return number <= max ? number : null
}

interface FieldProps {
  id: string
  label: string
  error?: string
  children: ReactNode
}

function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  )
}

function errorProps(id: FieldName, errors: FieldErrors) {
  return errors[id]
    ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` }
    : {}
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

  const [name, setName] = useState(product?.name ?? '')
  const [brandId, setBrandId] = useState(product?.brand_id ?? '')
  const [categoryId, setCategoryId] = useState(product?.category_id ?? '')
  const [salePrice, setSalePrice] = useState(product ? String(product.sale_price) : '')
  const [purchasePrice, setPurchasePrice] = useState(
    product ? String(product.purchase_price) : '',
  )
  const [quantity, setQuantity] = useState(product ? String(product.stock_quantity) : '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [isCorrectingStock, setIsCorrectingStock] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)

  const isQuantityEditable = !product || isCorrectingStock

  function toggleStockCorrection() {
    // Cancelling restores the stored quantity.
    if (isCorrectingStock && product) {
      setQuantity(String(product.stock_quantity))
      setFieldErrors((current) => ({ ...current, stock_quantity: undefined }))
    }
    setIsCorrectingStock(!isCorrectingStock)
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitLocked.current) return
    setErrorMessage(null)

    const sale = parseWholeNumber(salePrice, MAX_PRICE)
    const purchase = parseWholeNumber(purchasePrice, MAX_PRICE)
    const stock = parseWholeNumber(quantity, MAX_QUANTITY)
    const priceError = `Usa un número entero entre 0 y ${formatCLP(MAX_PRICE)}.`

    const errors: FieldErrors = {}
    if (!name.trim()) errors.name = 'Escribe el nombre.'
    if (!brandId) errors.brand_id = 'Elige una marca.'
    if (!salePrice.trim()) errors.sale_price = 'Escribe el precio de venta.'
    else if (sale === null) errors.sale_price = priceError
    if (purchase === null) errors.purchase_price = priceError
    if (isQuantityEditable && stock === null) {
      errors.stock_quantity = 'Usa un número entero de 0 o más, sin puntos.'
    }
    setFieldErrors(errors)

    const [firstInvalid] = Object.keys(errors)
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }
    if (sale === null || purchase === null) return

    if (!navigator.onLine) {
      setErrorMessage(OFFLINE_ERROR)
      return
    }

    const fields: Omit<NewProduct, 'stock_quantity'> = {
      name: name.trim(),
      brand_id: brandId,
      category_id: categoryId || null,
      sale_price: sale,
      purchase_price: purchase,
      description: description.trim() || null,
    }

    isSubmitLocked.current = true
    setIsSaving(true)

    try {
      let result
      if (!product) {
        if (stock === null) return
        result = await createProduct({ ...fields, stock_quantity: stock })
      } else {
        result = await updateProduct(
          product.id,
          isCorrectingStock && stock !== null
            ? { ...fields, stock_quantity: stock }
            : fields,
        )
      }

      if (result === 'saved') onSaved()
      else setErrorMessage(result === 'rejected' ? REJECTED_ERROR : UNCONFIRMED_ERROR)
    } catch {
      setErrorMessage(UNCONFIRMED_ERROR)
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
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-4">
            <Field id="name" label="Nombre" error={fieldErrors.name}>
              <input
                id="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={inputClass}
                {...errorProps('name', fieldErrors)}
              />
            </Field>

            <Field id="brand_id" label="Marca" error={fieldErrors.brand_id}>
              <select
                id="brand_id"
                required
                value={brandId}
                onChange={(event) => setBrandId(event.target.value)}
                className={inputClass}
                {...errorProps('brand_id', fieldErrors)}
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
              <select
                id="category_id"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="">Sin categoría</option>
                {options.state.data.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              id="sale_price"
              label="Precio de venta"
              error={fieldErrors.sale_price}
            >
              <input
                id="sale_price"
                inputMode="numeric"
                required
                value={formatPriceInput(salePrice)}
                onChange={(event) => setSalePrice(toPriceDigits(event.target.value))}
                placeholder="$0"
                className={inputClass}
                {...errorProps('sale_price', fieldErrors)}
              />
            </Field>

            <Field
              id="purchase_price"
              label="Precio de compra (opcional)"
              error={fieldErrors.purchase_price}
            >
              <input
                id="purchase_price"
                inputMode="numeric"
                value={formatPriceInput(purchasePrice)}
                onChange={(event) => setPurchasePrice(toPriceDigits(event.target.value))}
                placeholder="$0"
                className={inputClass}
                {...errorProps('purchase_price', fieldErrors)}
              />
            </Field>

            <Field
              id="stock_quantity"
              label="Cantidad"
              error={fieldErrors.stock_quantity}
            >
              <input
                id="stock_quantity"
                inputMode="numeric"
                placeholder="Si la dejas vacía se guarda 0"
                readOnly={!isQuantityEditable}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className={inputClass}
                {...errorProps('stock_quantity', fieldErrors)}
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
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={`${inputClass} h-auto! py-2`}
              />
            </Field>

            {errorMessage && (
              <p role="alert" className={errorBoxClass}>
                {errorMessage}
              </p>
            )}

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
