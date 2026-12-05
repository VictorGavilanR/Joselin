import type { Customer } from './customer.ts'
import type { Product } from './product.ts'

export type DiscountType = 'none' | 'amount' | 'percent'
export type SaleItemKind = 'stock' | 'on_order'
export type PaymentMethod = 'efectivo' | 'transferencia'
/** What was paid when the sale was made. */
export type PaymentStatus = 'paid' | 'partial' | 'unpaid'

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
  /** Approximate date (`YYYY-MM-DD`) to collect what is owed; null when paid at once. */
  due_date: string | null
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
  /** Stock items only: units taken from each batch, adding up to `quantity`. */
  batches?: { batch_id: string; quantity: number }[]
}

/** What `create_sale` takes; the server computes the totals. */
export interface NewSale {
  customer_id: string
  discount_type: DiscountType
  discount_value: number
  payment_status: PaymentStatus
  /** `partial` only: what was paid now. */
  paid_amount: number | null
  payment_method: PaymentMethod | null
  /** `partial` and `unpaid` only (`YYYY-MM-DD`). */
  due_date: string | null
  note: string | null
  items: NewSaleItem[]
}

export type PaymentKind = 'payment' | 'refund'

/**
 * Row of the `payments` table. Payments belong to the customer's balance;
 * `sale_id` is set only on what was paid when a sale was made.
 */
export interface Payment {
  id: string
  customer_id: string | null
  sale_id: string | null
  kind: PaymentKind
  paid_at: string
  amount: number
  method: PaymentMethod
  note: string | null
  voided_at: string | null
  created_at: string
}

/** Row of the `customer_balances` view. */
export interface CustomerBalance {
  customer_id: string
  /** Non-voided sale totals. */
  sales_total: number
  /** Non-voided payments minus refunds. */
  paid_total: number
  /** What she owes; below 0 when she paid more than she bought. */
  balance: number
}

/** What `record_payment` takes. */
export interface NewPayment {
  customer_id: string
  amount: number
  method: PaymentMethod
  /** Day it was paid (`YYYY-MM-DD`). */
  paid_on: string
  note: string | null
}
