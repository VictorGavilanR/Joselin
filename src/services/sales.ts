import { supabase } from '../lib/supabase.ts'
import type { NewSale, SaleWithDetails } from '../types/sale.ts'
import { SAVE_TIMEOUT_MS, toSaveResult } from './saveResult.ts'

/** Every sale, newest first, with its customer and items. */
export async function listSales() {
  const { data, error } = await supabase
    .from('sales')
    .select(
      '*, customer:customers(name), items:sale_items(kind, quantity, position, product:products(name))',
    )
    .order('sold_at', { ascending: false })
    .overrideTypes<SaleWithDetails[], { merge: false }>()

  if (error) throw error

  // Items in the order they were added.
  for (const sale of data) sale.items.sort((a, b) => a.position - b.position)
  return data
}

/** Why the server refused a sale, from the message `create_sale` raises. */
export type SaleRejection =
  | 'not_enough_stock'
  | 'not_enough_batch_stock'
  | 'batch_not_found'
  | 'invalid_batch_split'
  | 'product_inactive'
  | 'product_not_found'
  | 'customer_required'
  | 'customer_inactive'
  | 'customer_not_found'
  | 'payment_method_required'
  | 'invalid_paid_amount'
  | 'due_date_required'
  | 'invalid_due_date'
  | 'other'

export type CreateSaleResult =
  | { status: 'saved' }
  | { status: 'unconfirmed' }
  | {
      status: 'rejected'
      reason: SaleRejection
      /** Product the refusal is about, when there is one. */
      productName?: string
      /** Units left of that product or batch (`not_enough_stock`, `not_enough_batch_stock`). */
      available?: number
    }

const REJECTIONS: SaleRejection[] = [
  'not_enough_stock',
  'not_enough_batch_stock',
  'batch_not_found',
  'invalid_batch_split',
  'product_inactive',
  'product_not_found',
  'customer_required',
  'customer_inactive',
  'customer_not_found',
  'payment_method_required',
  'invalid_paid_amount',
  'due_date_required',
  'invalid_due_date',
]

/** Refusals whose `detail` is the product's name. */
const ABOUT_PRODUCT: SaleRejection[] = [
  'not_enough_stock',
  'not_enough_batch_stock',
  'batch_not_found',
  'invalid_batch_split',
  'product_inactive',
]

/** Refusals that mean the products or their stock changed since they were loaded. */
export const STOCK_REJECTIONS: SaleRejection[] = [
  'not_enough_stock',
  'not_enough_batch_stock',
  'batch_not_found',
  'product_inactive',
  'product_not_found',
]

/** Records the sale, its stock deduction and what was paid together, or nothing. */
export async function createSale(sale: NewSale): Promise<CreateSaleResult> {
  const response = await supabase
    .rpc('create_sale', {
      p_customer_id: sale.customer_id,
      p_discount_type: sale.discount_type,
      p_discount_value: sale.discount_value,
      p_payment_status: sale.payment_status,
      p_paid_amount: sale.paid_amount,
      p_payment_method: sale.payment_method,
      p_due_date: sale.due_date,
      p_note: sale.note,
      p_items: sale.items,
    })
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))

  const result = toSaveResult(response)
  if (result === 'saved') return { status: 'saved' }
  if (result === 'unconfirmed' || !response.error) return { status: 'unconfirmed' }

  const { message, details, hint } = response.error
  const reason = REJECTIONS.find((known) => known === message) ?? 'other'
  const aboutProduct = ABOUT_PRODUCT.includes(reason)
  const available = hint ? Number(hint) : NaN

  return {
    status: 'rejected',
    reason,
    productName: aboutProduct && details ? details : undefined,
    available: Number.isInteger(available) ? available : undefined,
  }
}
