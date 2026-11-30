import type { ProductWithNames } from '../types/product.ts'
import { expiryStatus } from './date.ts'

export type Notification = { id: string; product: ProductWithNames } & (
  | { kind: 'expired' | 'soon'; date: string }
  | { kind: 'out-of-stock' }
)

const ORDER = { expired: 0, soon: 1, 'out-of-stock': 2 }

function sortKey(notification: Notification) {
  const date = notification.kind === 'out-of-stock' ? '' : notification.date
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

    const dates = product.batches
      .flatMap((batch) =>
        batch.quantity > 0 && batch.expiry_date ? [batch.expiry_date] : [],
      )
      .sort()

    return (['expired', 'soon'] as const).flatMap((kind) => {
      const date = dates.find((candidate) => expiryStatus(candidate) === kind)
      return date ? [{ id: `${product.id}-${kind}`, kind, date, product }] : []
    })
  })

  // The sort is stable: ties keep the products' alphabetical order.
  return notifications.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
}
