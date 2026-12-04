import { normalizeName } from '../lib/search.ts'
import { supabase } from '../lib/supabase.ts'
import type {
  BatchStock,
  Brand,
  Category,
  Product,
  ProductFields,
  ProductWithNames,
} from '../types/product.ts'
import {
  SAVE_TIMEOUT_MS,
  toDetailedSaveResult,
  toProductError,
  toSaveResult,
  type DetailedSaveResult,
  type ProductError,
  type SaveResult,
} from './saveResult.ts'

const LAST_CATEGORY = 'Otros'

export async function listBrands() {
  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .order('name')
    .overrideTypes<Brand[], { merge: false }>()

  if (error) throw error
  return data
}

export async function listCategories() {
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

/** Brands and categories, for the product form and the list filters. */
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

/** A product of the same brand whose name matches, active or deactivated. */
export type SameNameProduct = Pick<Product, 'id' | 'name' | 'is_active'>

/**
 * Products of `brandId` with the same name as `name`, ignoring case, accents
 * and extra spaces, as `create_product_with_stock` compares them.
 */
export async function findSameNameProducts(
  name: string,
  brandId: string,
): Promise<SameNameProduct[]> {
  const { data, error } = await supabase
    .from('products')
    .select('id, name, is_active')
    .eq('brand_id', brandId)
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .overrideTypes<SameNameProduct[], { merge: false }>()

  if (error) throw error
  const target = normalizeName(name)
  return data.filter((product) => normalizeName(product.name) === target)
}

/**
 * Saves the product and its first batch together, or neither. Without
 * `allowDuplicate`, a product of the same brand and name is refused as
 * `duplicate`.
 */
export async function createProduct(
  product: ProductFields,
  stock: BatchStock,
  allowDuplicate: boolean,
): Promise<DetailedSaveResult> {
  const response = await supabase
    .rpc('create_product_with_stock', {
      p_name: product.name,
      p_brand_id: product.brand_id,
      p_category_id: product.category_id,
      p_description: product.description,
      p_sale_price: product.sale_price,
      p_min_stock: product.min_stock,
      p_quantity: stock.quantity,
      p_expiry_date: stock.expiry_date,
      p_unit_cost: stock.unit_cost,
      p_allow_duplicate: allowDuplicate,
    })
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))

  return toDetailedSaveResult(response)
}

export async function updateProduct(
  id: string,
  changes: ProductFields,
): Promise<DetailedSaveResult> {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('products')
    .update(changes)
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toDetailedSaveResult(response)
}

/** A write on one product, with the refusals that get their own message. */
export type ProductWriteResult = SaveResult | ProductError

/** Deactivates or reactivates a product. */
export async function setProductActive(id: string, isActive: boolean): Promise<ProductWriteResult> {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('products')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toProductError(response) ?? toSaveResult(response)
}

/** `in-use`: the server refused because other records depend on the product. */
export type DeleteResult = ProductWriteResult | 'in-use'

// Raised by `delete_product` (foreign_key_violation) when something depends on it.
const IN_USE_CODE = '23503'

/** Deletes a product and its batches, only if nothing else depends on it. */
export async function deleteProduct(id: string): Promise<DeleteResult> {
  const response = await supabase
    .rpc('delete_product', { p_id: id })
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))

  if (response.error?.code === IN_USE_CODE) return 'in-use'
  return toProductError(response) ?? toSaveResult(response)
}
