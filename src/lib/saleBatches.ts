import type { ProductWithNames } from '../types/product.ts'
import { formatDate } from './date.ts'

export type SaleBatch = ProductWithNames['batches'][number]

/** Units of one batch for a stock item, as typed (digits). */
export interface BatchSplitValue {
  batch_id: string
  quantity: string
}

/** What the split logic reads of a form item. */
export interface SplitItem {
  product_id: string
  kind: 'stock' | 'on_order'
  quantity: string
  batches: BatchSplitValue[]
  /** The owner typed in the batch inputs: the split is no longer recomputed. */
  split_edited: boolean
}

const units = (text: string) => Number(text) || 0

/**
 * Batches with units, in the order `create_sale` uses when no split is sent:
 * nearest expiry first, batches without expiry last, then oldest.
 */
export function sellableBatches(batches: SaleBatch[]): SaleBatch[] {
  return batches
    .filter((batch) => batch.quantity > 0)
    .sort((a, b) => {
      if (a.expiry_date !== b.expiry_date) {
        if (a.expiry_date === null) return 1
        if (b.expiry_date === null) return -1
        return a.expiry_date < b.expiry_date ? -1 : 1
      }
      return a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
    })
}

/** "que vence el 15-01-2027" or "sin vencimiento", for messages. */
export function batchName(batch: Pick<SaleBatch, 'expiry_date'>) {
  return batch.expiry_date ? `que vence el ${formatDate(batch.expiry_date)}` : 'sin vencimiento'
}

/** A split is kept as typed only when the owner can see its inputs. */
function isEdited(item: SplitItem, batches: SaleBatch[]) {
  return item.split_edited && batches.length > 1
}

/**
 * The split each item should hold. Stock items whose split was edited keep
 * their numbers (re-mapped to the product's current batches). The others are
 * prefilled nearest expiry first with the units the edited ones leave, in the
 * order of the sale. Prefilling again on every change of quantity keeps the
 * common case (one item per product, no editing) right without any typing;
 * once the owner types a number, it is never overwritten.
 */
export function plannedSplits(
  items: SplitItem[],
  batchesOf: (productId: string) => SaleBatch[],
): BatchSplitValue[][] {
  const used = new Map<string, number>()
  const add = (batchId: string, quantity: number) =>
    used.set(batchId, (used.get(batchId) ?? 0) + quantity)

  const plans: (BatchSplitValue[] | null)[] = items.map((item) => {
    if (item.kind !== 'stock') return []
    const batches = sellableBatches(batchesOf(item.product_id))
    if (!isEdited(item, batches)) return null

    const typed = new Map(item.batches.map((split) => [split.batch_id, split.quantity]))
    return batches.map((batch) => {
      const quantity = typed.get(batch.id) ?? '0'
      add(batch.id, units(quantity))
      return { batch_id: batch.id, quantity }
    })
  })

  return items.map((item, index) => {
    const plan = plans[index]
    if (plan) return plan

    let needed = units(item.quantity)
    return sellableBatches(batchesOf(item.product_id)).map((batch) => {
      const free = Math.max(batch.quantity - (used.get(batch.id) ?? 0), 0)
      const taken = Math.min(needed, free)
      needed -= taken
      add(batch.id, taken)
      return { batch_id: batch.id, quantity: String(taken) }
    })
  })
}

/** Units each batch still has for one item, after the other stock items of the sale. */
export function batchesLeftFor(
  items: SplitItem[],
  index: number,
  batchesOf: (productId: string) => SaleBatch[],
) {
  const left = new Map(
    sellableBatches(batchesOf(items[index].product_id)).map((batch) => [batch.id, batch.quantity]),
  )
  items.forEach((item, other) => {
    if (other === index || item.kind !== 'stock') return
    for (const split of item.batches) {
      const current = left.get(split.batch_id)
      if (current !== undefined) left.set(split.batch_id, current - units(split.quantity))
    }
  })
  return left
}

/** Why an item's split cannot be saved, or null. */
export function splitProblem(
  items: SplitItem[],
  index: number,
  batchesOf: (productId: string) => SaleBatch[],
): string | null {
  const item = items[index]
  if (item.kind !== 'stock') return null

  const batches = sellableBatches(batchesOf(item.product_id))
  const left = batchesLeftFor(items, index, batchesOf)
  let sum = 0

  for (const batch of batches) {
    const typed = units(item.batches.find((split) => split.batch_id === batch.id)?.quantity ?? '')
    const available = Math.max(left.get(batch.id) ?? 0, 0)
    if (typed > available) {
      return `El lote ${batchName(batch)} tiene ${available} disponible${available === 1 ? '' : 's'}.`
    }
    sum += typed
  }

  const quantity = units(item.quantity)
  return sum === quantity ? null : `Los lotes suman ${sum} y la cantidad es ${quantity}.`
}
