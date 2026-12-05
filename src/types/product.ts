/** Rows of the `brands`, `categories`, `products` and `product_batches` tables. */
export interface Brand {
  id: string
  name: string
  created_at: string
}

export interface Category {
  id: string
  name: string
  created_at: string
}

export interface Product {
  id: string
  name: string
  brand_id: string
  category_id: string | null
  description: string | null
  sale_price: number
  stock_quantity: number
  /** Low-stock threshold; `null` means no alert. */
  min_stock: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProductBatch {
  id: string
  product_id: string
  quantity: number
  /** Calendar date as `YYYY-MM-DD`. */
  expiry_date: string | null
  /** Cost of one unit in whole CLP; `null` when not recorded. */
  unit_cost: number | null
  created_at: string
  updated_at: string
}

export type ProductWithNames = Product & {
  brand: Pick<Brand, 'name'>
  category: Pick<Category, 'name'> | null
  batches: Pick<ProductBatch, 'id' | 'quantity' | 'expiry_date' | 'created_at'>[]
}

/**
 * Columns the form writes; the database fills in the rest.
 * `stock_quantity` is computed from the batches and cannot be written.
 */
export type ProductFields = Pick<
  Product,
  | 'name'
  | 'brand_id'
  | 'category_id'
  | 'description'
  | 'sale_price'
  | 'min_stock'
>

/** Columns of a batch that the user fills in. */
export type BatchStock = Pick<ProductBatch, 'quantity' | 'expiry_date' | 'unit_cost'>
