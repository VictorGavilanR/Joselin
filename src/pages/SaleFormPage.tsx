import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, PackageSearch, Search, ShoppingBag, UserPlus } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react'
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
} from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import ChoiceGroup from '../components/ChoiceGroup.tsx'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import PriceInput from '../components/PriceInput.tsx'
import SaleItemFields from '../components/SaleItemFields.tsx'
import { OFFLINE_ERROR, showUnconfirmedError } from '../components/saveFeedback.ts'
import { Spinner } from '../components/Spinner.tsx'
import { formatCLP } from '../lib/currency.ts'
import type { FormHandle } from '../lib/leaveGuard.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import {
  CUSTOMER_REQUIRED_ERROR,
  MAX_PRICE,
  MAX_SALE_ITEMS,
  MAX_SALE_NOTE,
  saleSchema,
  type SaleFormData,
  type SaleFormValues,
  type SaleItemValues,
} from '../lib/saleSchema.ts'
import { saleTotals } from '../lib/saleTotals.ts'
import { matchesSearch } from '../lib/search.ts'
import { createSale, type CreateSaleResult } from '../services/sales.ts'
import type { Customer } from '../types/customer.ts'
import type { ProductWithNames } from '../types/product.ts'
import type { DiscountType } from '../types/sale.ts'

const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó la venta. Revisa tu conexión y la lista de ventas antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save-sale'

const PAID_OPTIONS = [
  { value: 'yes', label: 'Sí' },
  { value: 'no', label: 'No, queda saldo' },
] as const
const METHOD_OPTIONS = [
  { value: 'efectivo', label: 'Efectivo' },
  { value: 'transferencia', label: 'Transferencia' },
] as const

const EMPTY_SALE: SaleFormValues = {
  customer_id: '',
  items: [],
  discount_type: 'none',
  discount_value: '',
  paid_at_once: '',
  payment_method: '',
  note: '',
}

/** What the server's refusal means for the owner. */
function rejectionMessage(result: Extract<CreateSaleResult, { status: 'rejected' }>) {
  const name = result.productName ?? 'un producto'
  switch (result.reason) {
    case 'not_enough_stock':
      return result.available === undefined
        ? `No hay stock suficiente de ${name}. Revisa la cantidad.`
        : `No hay stock suficiente de ${name}: quedan ${result.available}. Revisa la cantidad.`
    case 'product_inactive':
      return `${name} está desactivado. Quítalo de la venta o reactívalo.`
    case 'product_not_found':
      return 'Uno de los productos ya no existe. Quítalo de la venta.'
    case 'customer_required':
      return CUSTOMER_REQUIRED_ERROR
    case 'customer_inactive':
    case 'customer_not_found':
      return 'El cliente elegido está desactivado. Elige otro o reactívalo.'
    default:
      return 'No se pudo guardar la venta. Revisa los datos e inténtalo de nuevo.'
  }
}

/** Screen order of the fields, to focus the first one with an error. */
function firstErrorId(errors: FieldErrors<SaleFormValues>, itemCount: number) {
  if (errors.customer_id) return 'customer'
  if (errors.items?.message || errors.items?.root?.message) return 'add-product'
  for (let index = 0; index < itemCount; index++) {
    const item = errors.items?.[index]
    for (const field of ['quantity', 'unit_price', 'unit_cost'] as const) {
      if (item?.[field]) return `items-${index}-${field}`
    }
  }
  if (errors.discount_value) return 'discount_value'
  if (errors.paid_at_once) return 'paid_at_once-yes'
  if (errors.payment_method) return 'payment_method-efectivo'
  if (errors.note) return 'note'
  return null
}

/** Units asked for in stock items, per product. */
function stockRequested(items: SaleItemValues[]) {
  const requested = new Map<string, number>()
  for (const item of items) {
    if (item.kind !== 'stock') continue
    requested.set(item.product_id, (requested.get(item.product_id) ?? 0) + (Number(item.quantity) || 0))
  }
  return requested
}

/** A titled part of the form. */
function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId()
  return (
    <Card className="@container">
      <CardContent>
        <div role="group" aria-labelledby={titleId} className="flex min-w-0 flex-col gap-5">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          {children}
        </div>
      </CardContent>
    </Card>
  )
}

interface SaleFormPageProps {
  ref: Ref<FormHandle>
  /** Active products, with their stock. */
  products: ProductWithNames[]
  /** Active customers. */
  customers: Customer[]
  onSaved: () => void
  onCancel: () => void
  /** The stock shown may be old: reload the products. */
  onStockChanged: () => void
}

function SaleFormPage({
  ref,
  products,
  customers,
  onSaved,
  onCancel,
  onStockChanged,
}: SaleFormPageProps) {
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isDirty },
  } = useForm<SaleFormValues, unknown, SaleFormData>({
    resolver: zodResolver(saleSchema),
    defaultValues: EMPTY_SALE,
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = useWatch({ control, name: 'items' })
  const discountType = useWatch({ control, name: 'discount_type' })
  const discountValue = useWatch({ control, name: 'discount_value' })
  const paidAtOnce = useWatch({ control, name: 'paid_at_once' })
  const [productQuery, setProductQuery] = useState('')
  // Products already in the sale, kept in case a reload no longer lists one.
  const [picked, setPicked] = useState<Record<string, ProductWithNames>>({})
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)
  // Once the sale is saved, closing the form loses nothing.
  const isSaved = useRef(false)

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  )
  const productOf = (id: string) => productById.get(id) ?? picked[id]
  const requested = stockRequested(items)
  const shortageOf = (productId: string) => {
    const units = requested.get(productId) ?? 0
    const product = productOf(productId)
    return product && units > product.stock_quantity ? units : null
  }

  const totals = saleTotals(
    items.map((item) => ({
      quantity: Number(item.quantity) || 0,
      unitPrice: Number(item.unit_price) || 0,
    })),
    discountType,
    Number(discountValue) || 0,
  )
  const needsCustomer = paidAtOnce === 'no' || items.some((item) => item.kind === 'on_order')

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

  function addProduct(product: ProductWithNames) {
    setPicked((current) => ({ ...current, [product.id]: product }))
    append({
      product_id: product.id,
      // Without stock it can only be sold on order.
      kind: product.stock_quantity > 0 ? 'stock' : 'on_order',
      quantity: '1',
      unit_price: String(Math.round(Number(product.sale_price))),
      unit_cost: '',
    })
  }

  function focusError(id: string | null) {
    if (id) document.getElementById(id)?.focus()
  }

  async function save(sale: SaleFormData) {
    if (isSubmitLocked.current) return

    // The server refuses it too; saying it here keeps the owner on the line.
    const shortIndex = items.findIndex(
      (item) => item.kind === 'stock' && shortageOf(item.product_id) !== null,
    )
    if (shortIndex >= 0) {
      const product = productOf(items[shortIndex].product_id)
      setError(`items.${shortIndex}.quantity`, {
        message: `Solo hay ${product?.stock_quantity ?? 0} en stock.`,
      })
      focusError(`items-${shortIndex}-quantity`)
      return
    }

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isSubmitLocked.current = true
    setIsSaving(true)

    try {
      const result = await createSale(sale)

      if (result.status === 'saved') {
        toast.dismiss(UNCONFIRMED_TOAST_ID)
        toast.success('Venta guardada')
        isSaved.current = true
        onSaved()
      } else if (result.status === 'rejected') {
        toast.error(rejectionMessage(result))
        // The stock or the products changed elsewhere: show what there is now.
        if (result.reason !== 'customer_required' && result.reason !== 'other') {
          onStockChanged()
        }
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

  const itemsError = errors.items?.message ?? errors.items?.root?.message
  const customerError = errors.customer_id?.message
  const discountError = errors.discount_value?.message
  const noteError = errors.note?.message

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <PageHeader title="Nueva venta" />

      <OfflineNotice />

      <form
        onSubmit={(event) =>
          handleSubmit(save, (formErrors) => focusError(firstErrorId(formErrors, items.length)))(
            event,
          )
        }
        noValidate
      >
        <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-5">
          <FormSection title="Cliente">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor="customer" className="text-sm leading-snug font-semibold">
              {needsCustomer ? 'Cliente' : 'Cliente (opcional)'}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Controller
                control={control}
                name="customer_id"
                render={({ field }) => (
                  <Combobox<Customer>
                    items={customers}
                    value={customers.find((customer) => customer.id === field.value) ?? null}
                    onValueChange={(customer) => field.onChange(customer?.id ?? '')}
                    itemToStringLabel={(customer) => customer.name}
                    filter={(customer, query) => matchesSearch(customer.name, query)}
                    disabled={isSaving}
                    autoHighlight
                  >
                    <ComboboxInput
                      id="customer"
                      placeholder="Busca por nombre"
                      showClear={field.value !== ''}
                      className="h-12 w-full min-w-0 flex-1"
                      onBlur={field.onBlur}
                      {...errorProps('customer', customerError)}
                    />
                    <ComboboxContent>
                      <ComboboxEmpty>No hay clientes con ese nombre.</ComboboxEmpty>
                      <ComboboxList>
                        {(customer: Customer) => (
                          <ComboboxItem key={customer.id} value={customer}>
                            <span className="wrap-anywhere">{customer.name}</span>
                          </ComboboxItem>
                        )}
                      </ComboboxList>
                    </ComboboxContent>
                  </Combobox>
                )}
              />
              <Link
                to={paths.newCustomer}
                state={FROM_LIST}
                className={buttonVariants({ variant: 'outline', size: 'lg', className: 'px-4' })}
              >
                <UserPlus aria-hidden="true" />
                Nuevo cliente
              </Link>
            </div>
            {customerError && (
              <p id="customer-error" className="text-sm font-medium text-destructive">
                {customerError}
              </p>
            )}
          </div>
          </FormSection>

          <FormSection title="Productos">
            <div className="flex min-w-0 flex-col gap-1.5">
              <label htmlFor="add-product" className="text-sm leading-snug font-semibold">
                Agregar producto
              </label>
              <Combobox<ProductWithNames>
                items={products}
                // Nothing stays selected: choosing a product adds it to the sale.
                value={null}
                onValueChange={(product) => {
                  if (!product) return
                  setProductQuery('')
                  addProduct(product)
                }}
                inputValue={productQuery}
                onInputValueChange={setProductQuery}
                itemToStringLabel={(product) => product.name}
                filter={(product, query) =>
                  matchesSearch(`${product.name} ${product.brand.name}`, query)
                }
                disabled={isSaving || fields.length >= MAX_SALE_ITEMS}
                autoHighlight
              >
                <ComboboxInput
                  id="add-product"
                  placeholder="Busca por nombre o marca"
                  showTrigger={false}
                  className="h-12 w-full"
                  {...errorProps('add-product', itemsError)}
                >
                  <InputGroupAddon align="inline-start" className="pl-3.5">
                    <Search aria-hidden="true" />
                  </InputGroupAddon>
                </ComboboxInput>
                <ComboboxContent>
                  <ComboboxEmpty>No hay productos con ese nombre.</ComboboxEmpty>
                  <ComboboxList>
                    {(product: ProductWithNames) => (
                      <ComboboxItem key={product.id} value={product}>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="wrap-anywhere">{product.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {product.brand.name} ·{' '}
                            {product.stock_quantity > 0
                              ? `Stock: ${product.stock_quantity}`
                              : 'Sin stock'}{' '}
                            · {formatCLP(Number(product.sale_price))}
                          </span>
                        </span>
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
              {itemsError && (
                <p id="add-product-error" className="text-sm font-medium text-destructive">
                  {itemsError}
                </p>
              )}
            </div>

            {fields.length === 0 ? (
              <p className="flex items-center gap-3 rounded-xl border border-dashed px-4 py-6 text-muted-foreground">
                <PackageSearch aria-hidden="true" className="size-6 shrink-0 text-primary" />
                Busca un producto arriba para agregarlo a la venta.
              </p>
            ) : (
              <ul aria-label="Productos de la venta" className="flex flex-col gap-3">
                {fields.map((field, index) => {
                  const item = items[index] ?? field
                  const product = productOf(item.product_id)
                  if (!product) return null

                  return (
                    <SaleItemFields
                      key={field.id}
                      index={index}
                      control={control}
                      errors={errors}
                      product={product}
                      kind={item.kind}
                      lineTotal={(Number(item.quantity) || 0) * (Number(item.unit_price) || 0)}
                      shortage={shortageOf(item.product_id)}
                      onRemove={() => remove(index)}
                      disabled={isSaving}
                    />
                  )
                })}
              </ul>
            )}
          </FormSection>

          <FormSection title="Descuento y total">
            <div className="grid min-w-0 grid-cols-1 items-start gap-5 @md:grid-cols-2">
              <Field id="discount_type" label="Descuento">
                <NativeSelect
                  id="discount_type"
                  className="w-full"
                  {...register('discount_type', {
                    // A value typed for the other kind would mean something else.
                    onChange: () => setValue('discount_value', ''),
                  })}
                >
                  <NativeSelectOption value="none">Sin descuento</NativeSelectOption>
                  <NativeSelectOption value="amount">Monto en pesos</NativeSelectOption>
                  <NativeSelectOption value="percent">Porcentaje</NativeSelectOption>
                </NativeSelect>
              </Field>

              {discountType !== 'none' && (
                <DiscountValueField
                  key={discountType}
                  type={discountType}
                  control={control}
                  error={discountError}
                />
              )}

              <dl className="flex flex-col gap-2 rounded-xl bg-muted/50 p-4 tabular-nums @md:col-span-2">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatCLP(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Descuento</dt>
                  <dd>{totals.discount > 0 ? `−${formatCLP(totals.discount)}` : formatCLP(0)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t pt-2">
                  <dt className="font-semibold">Total</dt>
                  <dd className="text-2xl font-semibold">{formatCLP(totals.total)}</dd>
                </div>
              </dl>

              <Field id="note" label="Nota (opcional)" error={noteError} className="@md:col-span-2">
                <Textarea
                  id="note"
                  rows={2}
                  maxLength={MAX_SALE_NOTE}
                  placeholder="Por ejemplo: entregar el viernes"
                  {...register('note')}
                  {...errorProps('note', noteError)}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Pago">
            <div className="grid min-w-0 grid-cols-1 items-start gap-5 @md:grid-cols-2">
              <Controller
                control={control}
                name="paid_at_once"
                render={({ field }) => (
                  <ChoiceGroup
                    name="paid_at_once"
                    legend="¿Pagó todo ahora?"
                    options={PAID_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.paid_at_once?.message}
                  />
                )}
              />

              {paidAtOnce === 'yes' && (
                <Controller
                  control={control}
                  name="payment_method"
                  render={({ field }) => (
                    <ChoiceGroup
                      name="payment_method"
                      legend="¿Cómo pagó?"
                      options={METHOD_OPTIONS}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.payment_method?.message}
                    />
                  )}
                />
              )}
            </div>
          </FormSection>

          <Button type="submit" size="lg" className="sm:self-end">
            {isSaving ? <Spinner /> : <ShoppingBag aria-hidden="true" />}
            {isSaving ? 'Guardando…' : 'Guardar venta'}
          </Button>
        </fieldset>
      </form>

      <Button variant="outline" onClick={onCancel} disabled={isSaving} className="sm:self-start">
        <ArrowLeft aria-hidden="true" />
        Volver
      </Button>
    </div>
  )
}

interface DiscountValueFieldProps {
  type: Exclude<DiscountType, 'none'>
  control: Control<SaleFormValues, unknown, SaleFormData>
  error?: string
}

/** CLP for an amount; a whole number from 0 to 100 for a percentage. */
function DiscountValueField({ type, control, error }: DiscountValueFieldProps) {
  return (
    <Field
      id="discount_value"
      label={type === 'percent' ? 'Porcentaje de descuento' : 'Monto del descuento'}
      error={error}
    >
      <Controller
        control={control}
        name="discount_value"
        render={({ field }) =>
          type === 'amount' ? (
            <PriceInput
              id="discount_value"
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              max={MAX_PRICE}
              autoComplete="off"
              {...errorProps('discount_value', error)}
            />
          ) : (
            <InputGroup className="h-12">
              <InputGroupInput
                id="discount_value"
                ref={field.ref}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={field.value}
                onBlur={field.onBlur}
                // Digits only, up to 100.
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 3)
                  if (digits === '' || Number(digits) <= 100) field.onChange(digits)
                }}
                {...errorProps('discount_value', error)}
              />
              <InputGroupAddon align="inline-end" className="pr-3.5 text-foreground">
                %
              </InputGroupAddon>
            </InputGroup>
          )
        }
      />
    </Field>
  )
}

export default SaleFormPage
