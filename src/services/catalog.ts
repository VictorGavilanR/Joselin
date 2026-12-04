import { supabase } from '../lib/supabase.ts'
import type { Brand, Category } from '../types/product.ts'
import { SAVE_TIMEOUT_MS, toDetailedSaveResult, type DetailedSaveResult } from './saveResult.ts'

/** The saved row when the server confirmed it. */
export type CatalogSaveResult<T> =
  | { result: 'saved'; item: T }
  | { result: Exclude<DetailedSaveResult, 'saved'> }

function toCatalogResult<T>(result: DetailedSaveResult, item: T | null): CatalogSaveResult<T> {
  if (result !== 'saved') return { result }
  // Saved without the row back: nothing to show, so treat it as unconfirmed.
  return item ? { result, item } : { result: 'unconfirmed' }
}

async function insertNamed<T>(
  table: 'brands' | 'categories',
  name: string,
): Promise<CatalogSaveResult<T>> {
  const response = await supabase
    .from(table)
    .insert({ name })
    .select('*')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toCatalogResult(toDetailedSaveResult(response), response.data as T | null)
}

/** Adds a brand. A name already taken (ignoring case and accents) is `duplicate`. */
export function createBrand(name: string): Promise<CatalogSaveResult<Brand>> {
  return insertNamed<Brand>('brands', name)
}

/** Adds a category. A name already taken (ignoring case and accents) is `duplicate`. */
export function createCategory(name: string): Promise<CatalogSaveResult<Category>> {
  return insertNamed<Category>('categories', name)
}

/** Changes a category's name; its products keep it. */
export async function renameCategory(
  id: string,
  name: string,
): Promise<CatalogSaveResult<Category>> {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('categories')
    .update({ name })
    .eq('id', id)
    .select('*')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toCatalogResult(toDetailedSaveResult(response), response.data as Category | null)
}
