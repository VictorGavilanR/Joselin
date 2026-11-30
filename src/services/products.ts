import { supabase } from '../lib/supabase.ts'
import type {
  BatchStock,
  Brand,
  Category,
  ProductFields,
  ProductWithNames,
} from '../types/product.ts'
import { SAVE_TIMEOUT_MS, toSaveResult } from './saveResult.ts'

const LAST_CATEGORY = 'Otros'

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

async function listProducts(isActive: boolean) {
  const { data, error } = await supabase
    .from('products')
    .select(
      '*, brand:brands(name), category:categories(name), batches:product_batches(quantity, expiry_date)',
    )
    .eq('is_active', isActive)
    .order('name')
    .overrideTypes<ProductWithNames[], { merge: false }>()

  if (error) throw error
  return data
}

export function listActiveProducts() {
  return listProducts(true)
}

export function listInactiveProducts() {
  return listProducts(false)
}

/** Saves the product and its first batch together, or neither. */
export async function createProduct(product: ProductFields, stock: BatchStock) {
  const response = await supabase
    .rpc('create_product_with_stock', {
      p_name: product.name,
      p_brand_id: product.brand_id,
      p_category_id: product.category_id,
      p_description: product.description,
      p_purchase_price: product.purchase_price,
      p_sale_price: product.sale_price,
      p_quantity: stock.quantity,
      p_expiry_date: stock.expiry_date,
    })
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))

  return toSaveResult(response)
}

export async function updateProduct(id: string, changes: ProductFields) {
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

/** Deactivates or reactivates a product. Products are never deleted. */
export async function setProductActive(id: string, isActive: boolean) {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('products')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}
