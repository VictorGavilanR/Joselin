import { z } from 'zod'
import type { NewSale } from '../types/sale.ts'
import { todayISO } from './date.ts'
import { saleTotals } from './saleTotals.ts'
import { MAX_QUANTITY, MAX_UNIT_COST, optionalUnitCost } from './stockSchema.ts'

// Column limits, checked by the server too.
export const MAX_SALE_NOTE = 500
export const MAX_SALE_ITEMS = 100
export const MAX_PRICE = MAX_UNIT_COST
export const MAX_PERCENT = 100

export const CUSTOMER_REQUIRED_ERROR = 'Elige un cliente para registrar la venta.'
export const DUE_DATE_ERROR = 'Elige hoy o una fecha futura.'

const DATE_PATTERN = /^(20\d{2}|2100)-\d{2}-\d{2}$/

const batchSplit = z.object({
  batch_id: z.string().min(1),
  quantity: z.string().trim(),
})

const item = z.object({
  product_id: z.string().min(1),
  kind: z.enum(['stock', 'on_order']),
  quantity: z
    .string()
    .trim()
    .refine(
      (text) => /^\d+$/.test(text) && Number(text) > 0 && Number(text) <= MAX_QUANTITY,
      'Escribe una cantidad mayor que 0.',
    )
    .transform(Number),
  unit_price: z
    .string()
    .trim()
    .refine(
      (text) => /^\d+$/.test(text) && Number(text) <= MAX_PRICE,
      'Escribe el precio, aunque sea $0.',
    )
    .transform(Number),
  unit_cost: optionalUnitCost,
  // Stock items: units per batch. The form checks it against the batches
  // (`splitProblem`), which this schema cannot see.
  batches: z.array(batchSplit),
  split_edited: z.boolean(),
})

/** Takes the form's text values and returns what `create_sale` gets. */
export const saleSchema = z
  .object({
    customer_id: z.string().min(1, CUSTOMER_REQUIRED_ERROR),
    items: z
      .array(item)
      .min(1, 'Agrega al menos un producto.')
      .max(MAX_SALE_ITEMS, `Usa ${MAX_SALE_ITEMS} productos o menos por venta.`),
    discount_type: z.enum(['none', 'amount', 'percent']),
    discount_value: z.string().trim(),
    payment_status: z.enum(['', 'paid', 'partial', 'unpaid']),
    paid_amount: z.string().trim(),
    payment_method: z.enum(['', 'efectivo', 'transferencia']),
    due_date: z.string(),
    note: z
      .string()
      .trim()
      .max(MAX_SALE_NOTE, `Usa ${MAX_SALE_NOTE} caracteres o menos.`),
  })
  .superRefine((sale, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message })

    if (sale.discount_type !== 'none') {
      const max = sale.discount_type === 'percent' ? MAX_PERCENT : MAX_PRICE
      if (!/^\d+$/.test(sale.discount_value) || Number(sale.discount_value) > max) {
        issue(
          'discount_value',
          sale.discount_type === 'percent'
            ? 'Escribe un porcentaje entre 0 y 100.'
            : 'Escribe el monto del descuento.',
        )
      }
    }

    const { total } = saleTotals(
      sale.items.map((line) => ({ quantity: line.quantity, unitPrice: line.unit_price })),
      sale.discount_type,
      Number(sale.discount_value) || 0,
    )

    switch (sale.payment_status) {
      case '':
        issue('payment_status', 'Indica cómo pagó.')
        break
      case 'paid':
        if (total > 0 && sale.payment_method === '') issue('payment_method', 'Indica el medio de pago.')
        break
      case 'partial': {
        const amount = Number(sale.paid_amount)
        if (!/^\d+$/.test(sale.paid_amount) || amount <= 0) {
          issue('paid_amount', 'Escribe cuánto abonó.')
        } else if (amount >= total) {
          issue(
            'paid_amount',
            'El abono debe ser menor que el total. Si pagó todo, elige "Pagó todo".',
          )
        }
        if (sale.payment_method === '') issue('payment_method', 'Indica el medio de pago.')
        break
      }
    }

    if (sale.payment_status === 'partial' || sale.payment_status === 'unpaid') {
      if (sale.due_date === '') {
        issue('due_date', 'Elige la fecha aproximada de cobro.')
      } else if (!DATE_PATTERN.test(sale.due_date) || sale.due_date < todayISO()) {
        issue('due_date', DUE_DATE_ERROR)
      }
    }
  })
  .transform((sale): NewSale => {
    const status = sale.payment_status === '' ? 'paid' : sale.payment_status

    return {
      customer_id: sale.customer_id,
      discount_type: sale.discount_type,
      discount_value: sale.discount_type === 'none' ? 0 : Number(sale.discount_value),
      payment_status: status,
      paid_amount: status === 'partial' ? Number(sale.paid_amount) : null,
      payment_method: status !== 'unpaid' && sale.payment_method !== '' ? sale.payment_method : null,
      due_date: status === 'paid' ? null : sale.due_date,
      note: sale.note === '' ? null : sale.note,
      items: sale.items.map((line) => {
        const batches = line.batches
          .map((split) => ({ batch_id: split.batch_id, quantity: Number(split.quantity) || 0 }))
          .filter((split) => split.quantity > 0)

        return {
          product_id: line.product_id,
          kind: line.kind,
          quantity: line.quantity,
          unit_price: line.unit_price,
          // The cost of a stock item comes from its batches.
          unit_cost: line.kind === 'on_order' ? line.unit_cost : null,
          // Without a split the server takes the units nearest expiry first.
          ...(line.kind === 'stock' && batches.length > 0 ? { batches } : {}),
        }
      }),
    }
  })

export type SaleFormValues = z.input<typeof saleSchema>
export type SaleFormData = z.output<typeof saleSchema>
export type SaleItemValues = SaleFormValues['items'][number]
