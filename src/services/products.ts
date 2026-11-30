import { supabase } from '../lib/supabase.ts'
import type {
  Brand,
  Category,
  NewProduct,
  ProductChanges,
  ProductWithNames,
} from '../types/product.ts'

const SAVE_TIMEOUT_MS = 15_000
const LAST_CATEGORY = 'Otros'

/**
 * `saved`: the server returned the written row.
 * `rejected`: the server answered that nothing was written.
 * `unconfirmed`: no usable answer, so the write may or may not have happened.
 */
export type SaveResult = 'saved' | 'rejected' | 'unconfirmed'

function toSaveResult({ error, status }: { error: unknown; status: number }): SaveResult {
  if (!error) return 'saved'
  // Status 0 means the request failed or timed out before a response arrived.
  return status === 0 || status >= 500 ? 'unconfirmed' : 'rejected'
}

async function listBrands() {
  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .order('name')
    .overrideTypes<Brand[], { merge: false }>()

  if (error) throw error
  return data
}

async function listCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .overrideTypes<Category[], { merge: false }>()

  if (error) throw error

  // Alphabetical, with the catch-all category at the end.
  return data.sort(
    (a, b) =>
      Number(a.name === LAST_CATEGORY) - Number(b.name === LAST_CATEGORY) ||
      a.name.localeCompare(b.name, 'es'),
  )
}

export async function listFormOptions() {
  const [brands, categories] = await Promise.all([listBrands(), listCategories()])
  return { brands, categories }
}

export async function listActiveProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*, brand:brands(name), category:categories(name)')
    .eq('is_active', true)
    .order('name')
    .overrideTypes<ProductWithNames[], { merge: false }>()

  if (error) throw error
  return data
}

export async function createProduct(product: NewProduct) {
  // Reading the row back is what confirms the write.
  const response = await supabase
    .from('products')
    .insert(product)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}

export async function updateProduct(id: string, changes: ProductChanges) {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('products')
    .update(changes)
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}
