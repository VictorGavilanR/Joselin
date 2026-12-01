import type { DiscountType } from '../types/sale.ts'

export interface SaleTotals {
  subtotal: number
  /** Discount applied in CLP, never more than the subtotal. */
  discount: number
  total: number
}

/**
 * Same math as `create_sale` on the server, which has the last word: a
 * percentage is rounded to whole CLP (half up) and the total is never below 0.
 */
export function saleTotals(
  lines: { quantity: number; unitPrice: number }[],
  discountType: DiscountType,
  discountValue: number,
): SaleTotals {
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
  const requested =
    discountType === 'amount'
      ? discountValue
      : discountType === 'percent'
        ? Math.round((subtotal * Math.min(discountValue, 100)) / 100)
        : 0
  const discount = Math.min(requested, subtotal)

  return { subtotal, discount, total: subtotal - discount }
}
