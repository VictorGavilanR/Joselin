import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Plus, TriangleAlert } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import CatalogNameDialog from '../components/CatalogNameDialog.tsx'
import { PRODUCT_DEACTIVATION } from '../components/deactivation.ts'
import DeactivateSection from '../components/DeactivateSection.tsx'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import PriceInput from '../components/PriceInput.tsx'
import QuantityInput from '../components/QuantityInput.tsx'
import {
  SESSION_ENDED_ERROR,
  OFFLINE_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { LoadingStatus, Spinner } from '../components/Spinner.tsx'
import StockBatches, { type StockStatus } from '../components/StockBatches.tsx'
import { useLoad } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { formatCLP } from '../lib/currency.ts'
import { expiryStatus, isIncompleteDate } from '../lib/date.ts'
import type { FormHandle } from '../lib/leaveGuard.ts'
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PRICE,
  productSchema,
  type ProductFormData,
  type ProductFormValues,
} from '../lib/productSchema.ts'
import { paths } from '../lib/routes.ts'
import { normalizeName } from '../lib/search.ts'
import { MAX_UNIT_COST } from '../lib/stockSchema.ts'
import { createBrand } from '../services/catalog.ts'
import {
  createProduct,
  findSameNameProducts,
  listFormOptions,
  updateProduct,
  type SameNameProduct,
} from '../services/products.ts'
import type { DetailedSaveResult } from '../services/saveResult.ts'
import type { Brand, Product } from '../types/product.ts'

const REJECTED_ERROR =
  'No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.'
const UNCONFIRMED_CREATE_ERROR =
  'No pudimos confirmar que se guardó. Revisa tu conexión. Si vuelves a tocar Guardar, primero revisamos si ya quedó guardado.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-save'
const DUPLICATE_ERROR =
  'Ya existe un producto con este nombre en esta marca. Si es otro producto, confírmalo para guardarlo.'
const MISSING_OPTION_ERROR = 'La marca o categoría elegida ya no existe. Elige otra.'
const NOT_FOUND_ERROR = 'Este producto ya no existe. Actualizamos la lista.'
const ALREADY_SAVED_MESSAGE = 'El producto sí se había guardado, así que no lo guardamos de nuevo.'
const RETRY_UNCHECKED_ERROR =
  'No pudimos comprobar si el intento anterior se guardó. Revisa la lista de productos antes de guardarlo de nuevo.'
const INCOMPLETE_DATE_ERROR = 'La fecha está incompleta. Complétala o bórrala.'
const PENDING_STOCK_ERROR =
  'Tienes un cambio de stock sin guardar. Guárdalo o descártalo antes de guardar el producto.'
const DEACTIVATE_UNSAVED_ERROR =
  'Tienes cambios sin guardar. Guárdalos o sal sin guardarlos antes de desactivar el producto.'
const DEACTIVATE_BUSY_ERROR = 'Espera a que termine de guardarse antes de desactivar.'

const EMPTY_VALUES: ProductFormValues = {
  name: '',
  brand_id: '',
  category_id: '',
  sale_price: '',
  min_stock: '',
  stock_quantity: '',
  expiry_date: '',
  unit_cost: '',
  description: '',
}

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = [
  'name',
  'brand_id',
  'description',
  'sale_price',
  'unit_cost',
  'stock_quantity',
  'min_stock',
  'expiry_date',
] as const

type FieldName = (typeof FIELD_ORDER)[number]

function focusFirstError(invalid: Partial<Record<FieldName, unknown>>) {
  const firstInvalid = FIELD_ORDER.find((field) => invalid[field])
  if (firstInvalid) document.getElementById(firstInvalid)?.focus()
}

/** Identifies a name within a brand, as the duplicate check compares them. */
function duplicateKeyOf(name: string, brandId: string) {
  const normalized = normalizeName(name)
  return normalized && brandId ? `${brandId}|${normalized}` : null
}

/**
 * A titled group of fields; two columns when the card is wide. Sections are
 * stacked in a `divide-y` list, which draws the line between them.
 */
function FormSection({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId()
  return (
    <div
      role="group"
      aria-labelledby={titleId}
      className="grid min-w-0 grid-cols-1 items-start gap-5 py-8 first:pt-0 last:pb-0 @md:grid-cols-2"
    >
      <h2 id={titleId} className="text-lg font-semibold @md:col-span-2">
        {title}
      </h2>
      {children}
    </div>
  )
}

/** A half-typed date reports an empty value, so the forms do not see it. */
function hasHalfTypedDate() {
  return [...document.querySelectorAll<HTMLInputElement>('input[type="date"]')].some(
    (input) => input.validity.badInput,
  )
}

/** A short line with a warning icon, for advice that does not block saving. */
function WarningLine({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-2 text-sm">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
      <span>{children}</span>
    </p>
  )
}

/** Same-name products found before a save, to tell a retry from a duplicate. */
interface PendingCheck {
  key: string
  /** Ids that already existed; `null` when they could not be looked up. */
  knownIds: string[] | null
}

interface ProductFormPageProps {
  ref: Ref<FormHandle>
  /** `null` creates a new product. */
  product: Product | null
  onSaved: () => void
  onCancel: () => void
  onStockChanged: () => void
  /** A new product was saved with "Guardar y añadir otro"; the form stays open. */
  onSavedAndStay?: () => void
}

function ProductFormPage({
  ref,
  product,
  onSaved,
  onCancel,
  onStockChanged,
  onSavedAndStay,
}: ProductFormPageProps) {
  const options = useLoad(listFormOptions)
  const isOnline = useOnlineStatus()
  const navigate = useNavigate()

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    setValue,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<ProductFormValues, unknown, ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      ...EMPTY_VALUES,
      name: product?.name ?? '',
      brand_id: product?.brand_id ?? '',
      category_id: product?.category_id ?? '',
      sale_price: product ? String(product.sale_price) : '',
      min_stock: product?.min_stock == null ? '' : String(product.min_stock),
      description: product?.description ?? '',
    },
    // A field that showed an error is checked again on each change.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: false,
  })
  /** Which button is saving, to show its spinner. */
  const [savingAction, setSavingAction] = useState<'save' | 'another' | null>(null)
  const isSaving = savingAction !== null
  // Blocks a second submit that arrives before the disabled state is rendered.
  // Deactivating holds it too, so leaving is blocked the same way.
  const isSubmitLocked = useRef(false)
  // Once the product is saved, closing the form loses nothing.
  const isSaved = useRef(false)
  // After "Guardar y añadir otro", once the fields are enabled again.
  const shouldFocusName = useRef(false)

  // Brands added here, shown before the options reload includes them.
  const [addedBrands, setAddedBrands] = useState<Brand[]>([])
  const [isBrandDialogOpen, setIsBrandDialogOpen] = useState(false)
  // A new brand is chosen once its option is rendered: a select ignores an
  // unknown value.
  const brandToChoose = useRef<string | null>(null)

  // Same-name products of the chosen brand, for the key they were looked up for.
  const [duplicates, setDuplicates] = useState<{
    key: string
    matches: SameNameProduct[]
  } | null>(null)
  // The key the user confirmed saving with although the name exists.
  const [confirmedKey, setConfirmedKey] = useState<string | null>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  // Set when a save stops at the duplicate warning, to focus its checkbox.
  const shouldFocusConfirm = useRef(false)
  // Set when a new product's save was not confirmed: the next save checks first.
  const pendingCheck = useRef<PendingCheck | null>(null)

  const [name, brandId, salePrice, unitCost, expiryDate] = useWatch({
    control,
    name: ['name', 'brand_id', 'sale_price', 'unit_cost', 'expiry_date'],
  })
  const originalKey = product ? duplicateKeyOf(product.name, product.brand_id) : null
  const currentKey = duplicateKeyOf(name, brandId)
  // An edit that keeps its name and brand has nothing new to check.
  const watchedKey = currentKey === originalKey ? null : currentKey
  const shownDuplicates =
    watchedKey && duplicates?.key === watchedKey ? duplicates.matches : []
  const isDuplicateConfirmed = watchedKey !== null && confirmedKey === watchedKey

  const loadedBrands = options.state.status === 'ready' ? options.state.data.brands : []
  const brands = [
    ...loadedBrands,
    ...addedBrands.filter((added) => !loadedBrands.some((brand) => brand.id === added.id)),
  ].sort((a, b) => a.name.localeCompare(b.name, 'es'))
  const categories = options.state.status === 'ready' ? options.state.data.categories : []

  // A reload may drop a brand that was deleted meanwhile.
  const isBrandMissing =
    options.state.status === 'ready' &&
    brandId !== '' &&
    !brands.some((brand) => brand.id === brandId)
  useEffect(() => {
    if (isBrandMissing) setValue('brand_id', '')
  }, [isBrandMissing, setValue])

  useEffect(() => {
    if (!brandToChoose.current) return
    setValue('brand_id', brandToChoose.current, {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    })
    brandToChoose.current = null
  }, [addedBrands, isSubmitted, setValue])

  const lookUpDuplicates = useCallback(
    async (lookupName: string, lookupBrandId: string) => {
      const key = duplicateKeyOf(lookupName, lookupBrandId)
      if (!key) return []
      const found = await findSameNameProducts(lookupName, lookupBrandId)
      const matches = found.filter((match) => match.id !== product?.id)
      setDuplicates({ key, matches })
      return matches
    },
    [product],
  )

  // Warns while typing, shortly after the name or the brand stops changing.
  useEffect(() => {
    if (!watchedKey) return
    const timer = setTimeout(() => {
      lookUpDuplicates(name, brandId).catch(() => {
        // Checked again when saving.
      })
    }, 500)
    return () => clearTimeout(timer)
  }, [watchedKey, name, brandId, lookUpDuplicates])

  // Focus moves once the fields are enabled again after saving.
  useEffect(() => {
    if (isSaving) return
    if (shouldFocusName.current) {
      shouldFocusName.current = false
      setFocus('name')
    } else if (shouldFocusConfirm.current && confirmRef.current) {
      shouldFocusConfirm.current = false
      confirmRef.current.focus()
    }
  }, [isSaving, shownDuplicates.length, setFocus])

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

  /** A half-typed date is marked on its field, since the form sees it as empty. */
  function markIncompleteDate() {
    if (product || !isIncompleteDate('expiry_date')) return false
    setError('expiry_date', { message: INCOMPLETE_DATE_ERROR })
    return true
  }

  function handleInvalid(invalid: Partial<Record<FieldName, unknown>>) {
    const isDateIncomplete = markIncompleteDate()
    focusFirstError(isDateIncomplete ? { ...invalid, expiry_date: true } : invalid)
  }

  function showDuplicateWarning() {
    toast.error(DUPLICATE_ERROR)
    shouldFocusConfirm.current = true
  }

  /** Ends a confirmed save: back to the list, or a clean form for the next one. */
  function finishSave(addAnother: boolean) {
    pendingCheck.current = null
    toast.dismiss(UNCONFIRMED_TOAST_ID)

    if (addAnother) {
      reset(EMPTY_VALUES)
      setDuplicates(null)
      setConfirmedKey(null)
      shouldFocusName.current = true
      onSavedAndStay?.()
      return
    }

    isSaved.current = true
    onSaved()
  }

  function handleResult(result: DetailedSaveResult, addAnother: boolean, check: PendingCheck | null) {
    switch (result) {
      case 'saved':
        toast.success('Producto guardado')
        finishSave(addAnother)
        return
      case 'duplicate':
        setConfirmedKey(null)
        showDuplicateWarning()
        return
      case 'missing-option':
        toast.error(MISSING_OPTION_ERROR)
        options.refresh()
        return
      case 'no-session':
        toast.error(SESSION_ENDED_ERROR)
        return
      case 'not-found':
        toast.error(NOT_FOUND_ERROR)
        onStockChanged()
        return
      case 'unconfirmed':
        if (product) {
          showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_ERROR)
        } else {
          // The first unconfirmed attempt's snapshot is the one to compare against.
          if (pendingCheck.current?.key !== check?.key || !pendingCheck.current?.knownIds) {
            pendingCheck.current = check
          }
          showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_CREATE_ERROR)
        }
        return
      default:
        toast.error(REJECTED_ERROR)
    }
  }

  async function save(
    { stock_quantity, expiry_date, unit_cost, ...data }: ProductFormData,
    addAnother: boolean,
  ) {
    if (isSubmitLocked.current) return

    // Saving closes the form, which would silently drop the stock change.
    if (stock.current.hasPending) {
      toast.error(PENDING_STOCK_ERROR)
      return
    }

    if (markIncompleteDate()) {
      document.getElementById('expiry_date')?.focus()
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
    const key = duplicateKeyOf(data.name, data.brand_id)
    const needsCheck = key !== null && key !== originalKey

    isSubmitLocked.current = true
    setSavingAction(addAnother ? 'another' : 'save')

    // Kept outside the try so a thrown save still remembers what it saw.
    let check: PendingCheck | null = key === null ? null : { key, knownIds: null }

    try {
      // Always looked up again: the list may have changed since the warning.
      let matches: SameNameProduct[] | null = null
      if (needsCheck) {
        try {
          matches = await lookUpDuplicates(data.name, data.brand_id)
        } catch {
          // The server checks new products again; edits are saved anyway.
        }
      }

      // A product that appeared after an unconfirmed save is that same save.
      const previous = pendingCheck.current
      const isRetry = !product && previous !== null && previous.key === key
      if (isRetry && matches && previous.knownIds) {
        const knownIds = previous.knownIds
        const created = matches.find((match) => !knownIds.includes(match.id))
        if (created) {
          toast.success(ALREADY_SAVED_MESSAGE, {
            action: { label: 'Abrir', onClick: () => navigate(paths.product(created.id)) },
          })
          finishSave(addAnother)
          return
        }
      }

      const allowDuplicate = key !== null && confirmedKey === key
      // With "guardarlo igual" the server does not stop a duplicate, so a retry
      // whose earlier save cannot be ruled out must not be sent.
      if (isRetry && allowDuplicate && (!matches || !previous.knownIds)) {
        toast.error(RETRY_UNCHECKED_ERROR)
        return
      }
      if (matches && matches.length > 0 && !allowDuplicate) {
        showDuplicateWarning()
        return
      }

      if (key !== null) {
        check = { key, knownIds: matches?.map((match) => match.id) ?? null }
      }

      const result = product
        ? await updateProduct(product.id, fields)
        : await createProduct(
            fields,
            { quantity: stock_quantity, expiry_date: expiry_date || null, unit_cost },
            allowDuplicate,
          )

      if (result === 'duplicate') {
        // Someone saved the same name meanwhile: show which one.
        await lookUpDuplicates(data.name, data.brand_id).catch(() => [])
      }
      handleResult(result, addAnother, check)
    } catch {
      handleResult('unconfirmed', addAnother, check)
    } finally {
      isSubmitLocked.current = false
      setSavingAction(null)
    }
  }

  const salePriceValue = salePrice === '' ? null : Number(salePrice)
  const unitCostValue = unitCost === '' ? null : Number(unitCost)
  const profit =
    salePriceValue !== null && unitCostValue !== null ? salePriceValue - unitCostValue : null
  const isExpiryPast =
    /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) && expiryStatus(expiryDate) === 'expired'

  const unitCostDescription =
    [errors.unit_cost && 'unit_cost-error', profit !== null && 'profit-hint']
      .filter(Boolean)
      .join(' ') || undefined
  const expiryDescription = [errors.expiry_date && 'expiry_date-error', isExpiryPast && 'expiry-past']
    .filter(Boolean)
    .join(' ')
  const brandDescription = [
    errors.brand_id && 'brand_id-error',
    brands.length === 0 && 'brand_id-empty',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Button
          variant="ghost"
          className="-ml-3 self-start px-3"
          disabled={isSaving}
          onClick={onCancel}
        >
          <ArrowLeft aria-hidden="true" />
          Volver
        </Button>
        <PageHeader
          title={product ? 'Editar producto' : 'Añadir producto'}
          detail={
            product ? undefined : 'Registra un producto para controlar su inventario y ventas.'
          }
        />
      </div>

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
              onSubmit={(event) => handleSubmit((data) => save(data, false), handleInvalid)(event)}
              noValidate
            >
              <fieldset disabled={isSaving} className="flex min-w-0 flex-col gap-6">
                {/* The controls carry `required`; this note explains the visual mark. */}
                <p aria-hidden="true" className="text-sm text-muted-foreground">
                  <span className="text-destructive">*</span> Obligatorio
                </p>

                <div className="flex min-w-0 flex-col divide-y divide-border">
                  <FormSection title="Información del producto">
                    <Field
                      id="name"
                      label="Nombre"
                      required
                      error={errors.name?.message}
                      className="@md:col-span-2"
                    >
                      <Input
                        id="name"
                        placeholder="Ej. Crema hidratante facial"
                        required
                        maxLength={MAX_NAME_LENGTH}
                        {...register('name')}
                        {...errorProps('name', errors.name?.message)}
                      />
                    </Field>

                    {shownDuplicates.length > 0 && (
                      <Alert variant="warning" role="status" className="@md:col-span-2">
                        <TriangleAlert aria-hidden="true" />
                        <AlertTitle className="text-base">
                          Ya existe un producto con este nombre en esta marca
                        </AlertTitle>
                        <AlertDescription className="flex flex-col gap-2 text-sm text-foreground">
                          <ul className="list-disc pl-5">
                            {shownDuplicates.map((match) => (
                              <li key={match.id} className="break-words">
                                «{match.name}»{match.is_active ? '' : ' (desactivado)'}
                              </li>
                            ))}
                          </ul>
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
                            <input
                              ref={confirmRef}
                              type="checkbox"
                              className="size-5 shrink-0 accent-primary"
                              checked={isDuplicateConfirmed}
                              onChange={(event) =>
                                setConfirmedKey(event.target.checked ? watchedKey : null)
                              }
                            />
                            Es otro producto: guardarlo igual
                          </label>
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* "Nueva marca" goes below the field's error, next to the select. */}
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <Field id="brand_id" label="Marca" required error={errors.brand_id?.message}>
                        <NativeSelect
                          id="brand_id"
                          className="w-full"
                          required
                          {...register('brand_id')}
                          {...errorProps('brand_id', errors.brand_id?.message)}
                          aria-describedby={brandDescription || undefined}
                        >
                          <NativeSelectOption value="">
                            {brands.length === 0 ? 'No hay marcas' : 'Seleccionar marca'}
                          </NativeSelectOption>
                          {brands.map((brand) => (
                            <NativeSelectOption key={brand.id} value={brand.id}>
                              {brand.name}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                        {brands.length === 0 && (
                          <p id="brand_id-empty" className="text-sm text-muted-foreground">
                            Todavía no hay marcas. Crea una con «Nueva marca» para poder guardar el
                            producto.
                          </p>
                        )}
                      </Field>
                      <Button
                        variant="ghost"
                        className="-ml-2 self-start px-2 text-primary hover:text-primary"
                        onClick={() => setIsBrandDialogOpen(true)}
                      >
                        <Plus aria-hidden="true" />
                        Nueva marca
                      </Button>
                    </div>

                    <Field id="category_id" label="Categoría">
                      <NativeSelect id="category_id" className="w-full" {...register('category_id')}>
                        <NativeSelectOption value="">Seleccionar categoría</NativeSelectOption>
                        {categories.map((category) => (
                          <NativeSelectOption key={category.id} value={category.id}>
                            {category.name}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </Field>

                    <Field
                      id="description"
                      label="Descripción"
                      error={errors.description?.message}
                      className="@md:col-span-2"
                    >
                      <Textarea
                        id="description"
                        rows={3}
                        placeholder="Agrega detalles del producto..."
                        maxLength={MAX_DESCRIPTION_LENGTH}
                        {...register('description')}
                        {...errorProps('description', errors.description?.message)}
                      />
                    </Field>
                  </FormSection>

                  <FormSection title="Precios">
                    <Field
                      id="sale_price"
                      label="Precio de venta por unidad"
                      required
                      error={errors.sale_price?.message}
                    >
                      <Controller
                        control={control}
                        name="sale_price"
                        render={({ field }) => (
                          <PriceInput
                            {...field}
                            id="sale_price"
                            placeholder="Ej. 9.990"
                            required
                            max={MAX_PRICE}
                            {...errorProps('sale_price', errors.sale_price?.message)}
                          />
                        )}
                      />
                    </Field>

                    {!product && (
                      <Field
                        id="unit_cost"
                        label="Costo de compra por unidad"
                        error={errors.unit_cost?.message}
                      >
                        <Controller
                          control={control}
                          name="unit_cost"
                          // The quantity's error depends on it.
                          rules={{ deps: ['stock_quantity'] }}
                          render={({ field }) => (
                            <PriceInput
                              {...field}
                              id="unit_cost"
                              placeholder="Ej. 6.500"
                              max={MAX_UNIT_COST}
                              {...errorProps('unit_cost', errors.unit_cost?.message)}
                              aria-describedby={unitCostDescription}
                            />
                          )}
                        />
                      </Field>
                    )}

                    {!product &&
                      profit !== null &&
                      (profit < 0 ? (
                        <div className="@md:col-span-2">
                          <WarningLine id="profit-hint">
                            Pierdes {formatCLP(-profit)} por unidad: el costo de compra es mayor
                            que el precio de venta.
                          </WarningLine>
                        </div>
                      ) : (
                        <p id="profit-hint" className="text-sm font-medium @md:col-span-2">
                          Ganancia por unidad: {formatCLP(profit)}
                        </p>
                      ))}
                  </FormSection>

                  <FormSection title="Inventario">
                    {!product && (
                      <Field
                        id="stock_quantity"
                        label="Stock inicial"
                        error={errors.stock_quantity?.message}
                      >
                        <Controller
                          control={control}
                          name="stock_quantity"
                          render={({ field }) => (
                            <QuantityInput
                              {...field}
                              id="stock_quantity"
                              placeholder="Ej. 20 unidades"
                              {...errorProps('stock_quantity', errors.stock_quantity?.message)}
                            />
                          )}
                        />
                      </Field>
                    )}

                    <Field id="min_stock" label="Stock mínimo" error={errors.min_stock?.message}>
                      <Controller
                        control={control}
                        name="min_stock"
                        render={({ field }) => (
                          <QuantityInput
                            {...field}
                            id="min_stock"
                            placeholder="Ej. 5 unidades"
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
                      <Field
                        id="expiry_date"
                        label="Fecha de vencimiento"
                        error={errors.expiry_date?.message}
                      >
                        <Input
                          id="expiry_date"
                          type="date"
                          // The quantity's error depends on it.
                          {...register('expiry_date', { deps: ['stock_quantity'] })}
                          {...errorProps('expiry_date', errors.expiry_date?.message)}
                          aria-describedby={expiryDescription || undefined}
                        />
                        {isExpiryPast && (
                          <WarningLine id="expiry-past">
                            Esta fecha ya pasó: el stock quedará como vencido.
                          </WarningLine>
                        )}
                      </Field>
                    )}
                  </FormSection>
                </div>

                <div className="flex flex-col gap-3 border-t border-border pt-6">
                  {!isOnline && (
                    <p role="status" className="text-sm font-medium text-destructive @md:text-right">
                      Sin conexión. Conéctate para guardar.
                    </p>
                  )}
                  <div className="flex flex-col gap-3 @md:flex-row-reverse @md:items-center">
                    <Button
                      type="submit"
                      size="lg"
                      disabled={!isOnline}
                      focusableWhenDisabled
                    >
                      {savingAction === 'save' && <Spinner />}
                      {savingAction === 'save' ? 'Guardando…' : 'Guardar producto'}
                    </Button>
                    {!product && (
                      <Button
                        variant="outline"
                        size="lg"
                        disabled={!isOnline}
                        focusableWhenDisabled
                        onClick={(event) =>
                          handleSubmit((data) => save(data, true), handleInvalid)(event)
                        }
                      >
                        {savingAction === 'another' && <Spinner />}
                        {savingAction === 'another' ? 'Guardando…' : 'Guardar y añadir otro'}
                      </Button>
                    )}
                  </div>
                </div>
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
        <DeactivateSection
          subject={PRODUCT_DEACTIVATION}
          item={product}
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

      <CatalogNameDialog
        open={isBrandDialogOpen}
        onClose={() => setIsBrandDialogOpen(false)}
        title="Nueva marca"
        description="La marca queda disponible para todos tus productos."
        label="Nombre de la marca"
        duplicateMessage="Ya existe una marca con ese nombre. Elígela en la lista."
        successMessage="Marca guardada"
        unconfirmedMessage="No pudimos confirmar que se guardó la marca. Revisa tu conexión y la lista de marcas antes de intentarlo de nuevo."
        save={createBrand}
        onUnconfirmed={options.refresh}
        onSaved={(brand) => {
          brandToChoose.current = brand.id
          setAddedBrands((current) => [...current, brand])
          setIsBrandDialogOpen(false)
          options.refresh()
        }}
      />
    </div>
  )
}

export default ProductFormPage
