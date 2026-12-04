import type { Product, ProductWithNames } from '../types/product.ts'
import { expiryStatus } from './date.ts'

/** Some units left, but no more than the minimum. Without stock is not low. */
export function isLowStock({ stock_quantity, min_stock }: Pick<Product, 'stock_quantity' | 'min_stock'>) {
  return min_stock !== null && stock_quantity > 0 && stock_quantity <= min_stock
}

/** Expiry dates of the batches that still have units, earliest first. */
export function expiryDates({ batches }: Pick<ProductWithNames, 'batches'>) {
  return batches
    .flatMap((batch) => (batch.quantity > 0 && batch.expiry_date ? [batch.expiry_date] : []))
    .sort()
}

/** Earliest date with that status, if any batch with units has it. */
export function firstExpiry(product: Pick<ProductWithNames, 'batches'>, kind: 'expired' | 'soon') {
  return expiryDates(product).find((date) => expiryStatus(date) === kind)
}

/** How many batches with units are already expired and how many expire soon. */
export function expiryCounts(product: Pick<ProductWithNames, 'batches'>) {
  const counts = { expired: 0, soon: 0 }
  for (const date of expiryDates(product)) {
    const status = expiryStatus(date)
    if (status !== 'ok') counts[status] += 1
  }
  return counts
}
