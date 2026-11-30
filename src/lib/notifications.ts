import type { ProductWithNames } from '../types/product.ts'
import { firstExpiry, isLowStock } from './productStatus.ts'

export type Notification = { id: string; product: ProductWithNames } & (
  | { kind: 'expired' | 'soon'; date: string }
  | { kind: 'out-of-stock' | 'low-stock' }
)

const ORDER = { expired: 0, soon: 1, 'out-of-stock': 2, 'low-stock': 3 }

function sortKey(notification: Notification) {
  const date = 'date' in notification ? notification.date : ''
  return `${ORDER[notification.kind]}${date}`
}

/**
 * One notice per product and kind, with the earliest date of that kind. Emptied
 * batches are ignored. Expects active products only.
 */
export function getNotifications(products: ProductWithNames[]) {
  const notifications = products.flatMap((product): Notification[] => {
    if (product.stock_quantity === 0) {
      return [{ id: `${product.id}-out`, kind: 'out-of-stock', product }]
    }

    const expiry = (['expired', 'soon'] as const).flatMap((kind): Notification[] => {
      const date = firstExpiry(product, kind)
      return date ? [{ id: `${product.id}-${kind}`, kind, date, product }] : []
    })

    return isLowStock(product)
      ? [...expiry, { id: `${product.id}-low`, kind: 'low-stock', product }]
      : expiry
  })

  // The sort is stable: ties keep the products' alphabetical order.
  return notifications.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
}
