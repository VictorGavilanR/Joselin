import type { ProductWithNames } from '../types/product.ts'
import type { Meeting, PaymentReminder } from '../types/reminder.ts'
import { firstExpiry, isLowStock } from './productStatus.ts'
import { meetingsLeftToday, paymentStatus, splitPayments } from './reminderStatus.ts'

export type ProductNotification = { id: string; product: ProductWithNames } & (
  | { kind: 'expired' | 'soon'; date: string }
  | { kind: 'out-of-stock' | 'low-stock' }
)

export type ReminderNotification =
  | { id: string; kind: 'meeting-today'; meeting: Meeting }
  | { id: string; kind: 'payment-overdue' | 'payment-soon'; payment: PaymentReminder }

export type Notification = ProductNotification | ReminderNotification

const ORDER = { expired: 0, soon: 1, 'out-of-stock': 2, 'low-stock': 3 }

function sortKey(notification: ProductNotification) {
  const date = 'date' in notification ? notification.date : ''
  return `${ORDER[notification.kind]}${date}`
}

/**
 * One notice per product and kind, with the earliest date of that kind. Emptied
 * batches are ignored. Expects active products only.
 */
export function getNotifications(products: ProductWithNames[]) {
  const notifications = products.flatMap((product): ProductNotification[] => {
    if (product.stock_quantity === 0) {
      return [{ id: `${product.id}-out`, kind: 'out-of-stock', product }]
    }

    const expiry = (['expired', 'soon'] as const).flatMap((kind): ProductNotification[] => {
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

/**
 * Overdue payments, today's meetings that have not started yet and payments
 * due within 7 days, in that order; each group by date and time.
 */
export function getReminderNotifications(
  meetings: Meeting[],
  payments: PaymentReminder[],
  now = new Date(),
): ReminderNotification[] {
  const pending = splitPayments(payments).pending
  const payment = (kind: 'overdue' | 'soon') =>
    pending
      .filter((reminder) => paymentStatus(reminder, now) === kind)
      .map((reminder) => ({
        id: `${reminder.id}-payment`,
        kind: `payment-${kind}` as const,
        payment: reminder,
      }))

  return [
    ...payment('overdue'),
    ...meetingsLeftToday(meetings, now).map((meeting) => ({
      id: `${meeting.id}-meeting`,
      kind: 'meeting-today' as const,
      meeting,
    })),
    ...payment('soon'),
  ]
}
