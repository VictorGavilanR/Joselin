import { zodResolver } from '@hookform/resolvers/zod'
import { PackageOpen, Pencil, Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import {
  addStockSchema,
  batchCorrectionSchema,
  type BatchFormData,
  type BatchFormValues,
} from '../lib/stockSchema.ts'
import { addBatch, listBatches, updateBatch } from '../services/batches.ts'
import type { SaveResult } from '../services/saveResult.ts'
import type { BatchStock, ProductBatch } from '../types/product.ts'
import BatchForm from './BatchForm.tsx'
import ExpiryInfo from './ExpiryInfo.tsx'
import Field from './Field.tsx'
import LoadError from './LoadError.tsx'
import { LoadingStatus, Spinner } from './Spinner.tsx'
import { OFFLINE_ERROR, showUnconfirmedError } from './saveFeedback.ts'

interface SaveMessages {
  saved: string
  rejected: string
  unconfirmed: string
  /** Identifies the unconfirmed toast, to dismiss it after a later success. */
  toastId: string
}

export interface StockStatus {
  /** A stock change is being written. */
  isSaving: boolean
  /** Something typed here is not saved. */
  hasChanges: boolean
  /** Saving, changed or with a correction open. */
  hasPending: boolean
}

interface CorrectionFormProps {
  batch: ProductBatch
  disabled: boolean
  onSubmit: (stock: BatchStock) => void
  onCancel: () => void
  /** Reports whether the batch was modified; `false` again on closing. */
  onDirtyChange: (isDirty: boolean) => void
}

function CorrectionForm({
  batch,
  disabled,
  onSubmit,
  onCancel,
  onDirtyChange,
}: CorrectionFormProps) {
  const form = useForm<BatchFormValues, unknown, BatchFormData>({
    resolver: zodResolver(batchCorrectionSchema),
    defaultValues: {
      quantity: String(batch.quantity),
      expiry_date: batch.expiry_date ?? '',
      unit_cost: batch.unit_cost == null ? '' : String(batch.unit_cost),
    },
  })
  const { isDirty } = form.formState

  useEffect(() => {
    onDirtyChange(isDirty)
    return () => onDirtyChange(false)
  }, [isDirty, onDirtyChange])

  return (
    <BatchForm
      idPrefix={`batch-${batch.id}`}
      form={form}
      disabled={disabled}
      onSubmit={onSubmit}
    >
      <p className="text-sm text-muted-foreground">
        Con cantidad 0, este lote deja de mostrarse.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit">Guardar corrección</Button>
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </BatchForm>
  )
}

interface StockBatchesProps {
  productId: string
  onStatusChange: (status: StockStatus) => void
  /** Called after a write that changed, or may have changed, the stock. */
  onStockChanged: () => void
}

/** Stock of an existing product. Every change here is saved on its own. */
function StockBatches({
  productId,
  onStatusChange,
  onStockChanged,
}: StockBatchesProps) {
  const load = useCallback(() => listBatches(productId), [productId])
  const { state, retry } = useLoad(load)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSaveLocked = useRef(false)

  const addForm = useForm<BatchFormValues, unknown, BatchFormData>({
    resolver: zodResolver(addStockSchema),
    defaultValues: { quantity: '', expiry_date: '', unit_cost: '' },
  })
  const { isDirty } = addForm.formState

  const [isCorrectionDirty, setIsCorrectionDirty] = useState(false)

  const hasChanges = isDirty || isCorrectionDirty
  const hasPending = isSaving || isDirty || editingId !== null
  useEffect(() => {
    onStatusChange({ isSaving, hasChanges, hasPending })
  }, [isSaving, hasChanges, hasPending, onStatusChange])

  /** Returns the result, or `null` if nothing was sent. */
  async function saveStock(
    write: () => Promise<SaveResult>,
    messages: SaveMessages,
  ) {
    if (isSaveLocked.current) return null

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return null
    }

    isSaveLocked.current = true
    setIsSaving(true)

    let result: SaveResult
    try {
      result = await write()
    } catch {
      result = 'unconfirmed'
    }

    if (result === 'saved') {
      toast.dismiss(messages.toastId)
      toast.success(messages.saved)
    } else if (result === 'rejected') {
      toast.error(messages.rejected)
    } else {
      showUnconfirmedError(messages.toastId, messages.unconfirmed)
    }

    if (result !== 'rejected') onStockChanged()

    isSaveLocked.current = false
    setIsSaving(false)
    return result
  }

  async function add(stock: BatchStock) {
    const result = await saveStock(() => addBatch(productId, stock), {
      saved: 'Stock agregado',
      rejected: 'No se pudo agregar el stock. Revisa los datos e inténtalo de nuevo.',
      unconfirmed:
        'No pudimos confirmar que se agregó el stock. Revisa los lotes antes de intentarlo de nuevo.',
      toastId: 'unconfirmed-add-stock',
    })

    if (result === 'saved') addForm.reset()
    // Reload after an unconfirmed save too, to show what the server has.
    if (result === 'saved' || result === 'unconfirmed') retry()
  }

  async function correct(batchId: string, stock: BatchStock) {
    const result = await saveStock(() => updateBatch(batchId, stock), {
      saved: 'Lote corregido',
      rejected: 'No se pudo corregir el lote. Revisa los datos e inténtalo de nuevo.',
      unconfirmed:
        'No pudimos confirmar que se guardó la corrección. Revisa los lotes antes de intentarlo de nuevo.',
      toastId: `unconfirmed-batch-${batchId}`,
    })

    if (result === 'saved' || result === 'unconfirmed') {
      setEditingId(null)
      retry()
    }
  }

  const batches =
    state.status === 'ready' ? state.data.filter((batch) => batch.quantity > 0) : []

  return (
    <section aria-labelledby="stock-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="stock-title" className="font-heading text-xl font-semibold">
          Stock
        </h2>
        <p className="text-sm text-muted-foreground">
          Los cambios de stock se guardan con sus propios botones.
        </p>
      </div>

      <Card>
        <CardContent className="gap-5">
          {state.status === 'loading' && (
            <LoadingStatus label="Cargando stock…">
              <Skeleton className="h-12" />
              <Skeleton className="h-24" />
            </LoadingStatus>
          )}

          {state.status === 'error' && (
            <LoadError message="No se pudo cargar el stock." onRetry={retry} />
          )}

          {state.status === 'ready' && (
            <>
              <Field id="total_quantity" label="Cantidad total">
                <Input
                  id="total_quantity"
                  readOnly
                  value={batches.reduce((total, batch) => total + batch.quantity, 0)}
                  className="border-border bg-muted text-xl font-semibold tabular-nums"
                />
              </Field>

              {batches.length === 0 ? (
                <p className="flex items-center gap-3 rounded-lg border border-dashed border-secondary p-4 text-muted-foreground">
                  <PackageOpen aria-hidden="true" className="size-5 shrink-0" />
                  Este producto no tiene unidades.
                </p>
              ) : (
                <ul className="flex flex-col divide-y rounded-lg border">
                  {batches.map((batch) => (
                    <li
                      key={batch.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold tabular-nums">
                          Cantidad: {batch.quantity}
                        </span>
                        {batch.expiry_date ? (
                          <ExpiryInfo date={batch.expiry_date} />
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Sin fecha de vencimiento
                          </span>
                        )}
                        <span className="text-sm text-muted-foreground tabular-nums">
                          {batch.unit_cost == null
                            ? 'Sin precio de compra por unidad'
                            : `Precio de compra por unidad: ${formatCLP(batch.unit_cost)}`}
                        </span>
                      </div>

                      {editingId === batch.id ? (
                        <div className="rounded-lg bg-muted p-4 sm:w-full">
                          <CorrectionForm
                            batch={batch}
                            disabled={isSaving}
                            onSubmit={(stock) => correct(batch.id, stock)}
                            onCancel={() => setEditingId(null)}
                            onDirtyChange={setIsCorrectionDirty}
                          />
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          onClick={() => setEditingId(batch.id)}
                          // One correction at a time, so no typed change is discarded.
                          disabled={isSaving || editingId !== null}
                        >
                          <Pencil aria-hidden="true" />
                          Corregir lote
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          <div className="flex flex-col gap-4 rounded-lg bg-muted p-4">
            <h3 className="text-lg font-semibold">Agregar stock</h3>
            <BatchForm
              idPrefix="add-stock"
              form={addForm}
              // Reloading after an add would discard an open correction.
              disabled={isSaving || editingId !== null}
              onSubmit={add}
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit">
                  {isSaving ? <Spinner /> : <Plus aria-hidden="true" />}
                  {isSaving ? 'Guardando…' : 'Agregar stock'}
                </Button>
                {isDirty && (
                  <Button variant="outline" onClick={() => addForm.reset()}>
                    Descartar
                  </Button>
                )}
              </div>
            </BatchForm>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}

export default StockBatches
