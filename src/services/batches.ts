import { supabase } from '../lib/supabase.ts'
import type { BatchStock, ProductBatch } from '../types/product.ts'
import { SAVE_TIMEOUT_MS, toSaveResult } from './saveResult.ts'

/** Nearest expiry first; batches without a date go last. */
export async function listBatches(productId: string) {
  const { data, error } = await supabase
    .from('product_batches')
    .select('*')
    .eq('product_id', productId)
    .order('expiry_date', { nullsFirst: false })
    .order('created_at')
    .overrideTypes<ProductBatch[], { merge: false }>()

  if (error) throw error
  return data
}

export async function addBatch(productId: string, stock: BatchStock) {
  // Reading the row back is what confirms the write.
  const response = await supabase
    .from('product_batches')
    .insert({ product_id: productId, ...stock })
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}

export async function updateBatch(id: string, stock: BatchStock) {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('product_batches')
    .update(stock)
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}
