/** Rows of the `brands`, `categories` and `products` tables. */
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
  purchase_price: number
  sale_price: number
  stock_quantity: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ProductWithNames = Product & {
  brand: Pick<Brand, 'name'>
  category: Pick<Category, 'name'> | null
}

/** Columns the form writes; the database fills in the rest. */
export type NewProduct = Pick<
  Product,
  | 'name'
  | 'brand_id'
  | 'category_id'
  | 'description'
  | 'purchase_price'
  | 'sale_price'
  | 'stock_quantity'
>

/** `stock_quantity` is sent only when the user explicitly corrects the stock. */
export type ProductChanges = Omit<NewProduct, 'stock_quantity'> &
  Partial<Pick<NewProduct, 'stock_quantity'>>
