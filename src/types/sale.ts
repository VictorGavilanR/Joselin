import type { Customer } from './customer.ts'
import type { Product } from './product.ts'

export type DiscountType = 'none' | 'amount' | 'percent'
export type SaleItemKind = 'stock' | 'on_order'
export type PaymentMethod = 'efectivo' | 'transferencia'

/** Row of the `sales` table. Amounts are whole CLP. */
export interface Sale {
  id: string
  customer_id: string | null
  sold_at: string
  subtotal: number
  discount_type: DiscountType
  /** CLP for `amount`, 0 to 100 for `percent`. */
  discount_value: number
  /** Discount applied in CLP. */
  discount_amount: number
  total: number
  paid_at_once: boolean
  note: string | null
  voided_at: string | null
  created_at: string
}

/** Row of the `sale_items` table. */
export interface SaleItem {
  id: string
  sale_id: string
  product_id: string
  kind: SaleItemKind
  quantity: number
  unit_price: number
  line_total: number
  /** On-order items only. */
  unit_cost: number | null
  /** On-order items only ("Entregado"). */
  delivered: boolean | null
  position: number
}

/** A sale as the list shows it. */
export type SaleWithDetails = Sale & {
  customer: Pick<Customer, 'name'> | null
  items: (Pick<SaleItem, 'kind' | 'quantity' | 'position'> & {
    product: Pick<Product, 'name'>
  })[]
}

/** One item as `create_sale` takes it. */
export interface NewSaleItem {
  product_id: string
  kind: SaleItemKind
  quantity: number
  unit_price: number
  unit_cost: number | null
}

/** What `create_sale` takes; the server computes the totals. */
export interface NewSale {
  customer_id: string | null
  discount_type: DiscountType
  discount_value: number
  paid_at_once: boolean
  payment_method: PaymentMethod | null
  note: string | null
  items: NewSaleItem[]
}
