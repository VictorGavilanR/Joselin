import { z } from 'zod'
import type { NewPayment } from '../types/sale.ts'
import { formatCLP } from './currency.ts'
import { todayISO } from './date.ts'

// Column limit, checked by the server too.
export const MAX_PAYMENT_NOTE = 500
// The server refuses earlier dates.
export const MIN_PAID_ON = '2020-01-01'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const PAID_ON_ERROR = 'Elige hoy o una fecha pasada, desde 2020.'

export const amountAboveBalanceError = (balance: number) =>
  `El monto no puede ser mayor que lo que debe (${formatCLP(balance)}).`

export interface PaymentFormValues {
  /** Whole-peso digits. */
  amount: string
  method: '' | 'efectivo' | 'transferencia'
  /** `YYYY-MM-DD`. */
  paid_on: string
  note: string
}

/** Checks an abono against what the customer owes now. */
export function paymentSchema(customerId: string, balance: number) {
  return z
    .object({
      amount: z.string().trim(),
      method: z.enum(['', 'efectivo', 'transferencia']),
      paid_on: z.string(),
      note: z.string().trim().max(MAX_PAYMENT_NOTE, `Usa ${MAX_PAYMENT_NOTE} caracteres o menos.`),
    })
    .superRefine((values, context) => {
      const issue = (path: keyof PaymentFormValues, message: string) =>
        context.addIssue({ code: 'custom', path: [path], message })

      const amount = /^\d+$/.test(values.amount) ? Number(values.amount) : 0
      if (amount <= 0) issue('amount', 'Escribe un monto mayor que $0.')
      else if (amount > balance) issue('amount', amountAboveBalanceError(balance))

      if (values.method === '') issue('method', 'Indica cómo pagó.')

      if (values.paid_on === '') issue('paid_on', 'Elige la fecha del abono.')
      else if (
        !DATE_PATTERN.test(values.paid_on) ||
        values.paid_on < MIN_PAID_ON ||
        values.paid_on > todayISO()
      ) {
        issue('paid_on', PAID_ON_ERROR)
      }
    })
    .transform(
      (values): NewPayment => ({
        customer_id: customerId,
        amount: Number(values.amount),
        // Checked above.
        method: values.method as NewPayment['method'],
        paid_on: values.paid_on,
        note: values.note === '' ? null : values.note,
      }),
    )
}
