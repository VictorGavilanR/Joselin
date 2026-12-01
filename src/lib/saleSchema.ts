import { z } from 'zod'
import type { NewSale } from '../types/sale.ts'
import { MAX_QUANTITY, MAX_UNIT_COST, optionalUnitCost } from './stockSchema.ts'

// Column limits, checked by the server too.
export const MAX_SALE_NOTE = 500
export const MAX_SALE_ITEMS = 100
export const MAX_PRICE = MAX_UNIT_COST
export const MAX_PERCENT = 100

export const CUSTOMER_REQUIRED_ERROR =
  'Elige una clienta: es necesaria si queda saldo por pagar o hay productos por pedido.'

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
})

/** Takes the form's text values and returns what `create_sale` gets. */
export const saleSchema = z
  .object({
    customer_id: z.string(),
    items: z
      .array(item)
      .min(1, 'Agrega al menos un producto.')
      .max(MAX_SALE_ITEMS, `Usa ${MAX_SALE_ITEMS} productos o menos por venta.`),
    discount_type: z.enum(['none', 'amount', 'percent']),
    discount_value: z.string().trim(),
    paid_at_once: z.enum(['', 'yes', 'no']),
    payment_method: z.enum(['', 'efectivo', 'transferencia']),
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

    if (sale.paid_at_once === '') issue('paid_at_once', 'Indica si pagó todo ahora.')
    if (sale.paid_at_once === 'yes' && sale.payment_method === '') {
      issue('payment_method', 'Indica cómo pagó.')
    }

    const hasOnOrder = sale.items.some((line) => line.kind === 'on_order')
    if (sale.customer_id === '' && (sale.paid_at_once === 'no' || hasOnOrder)) {
      issue('customer_id', CUSTOMER_REQUIRED_ERROR)
    }
  })
  .transform(
    (sale): NewSale => ({
      customer_id: sale.customer_id || null,
      discount_type: sale.discount_type,
      discount_value: sale.discount_type === 'none' ? 0 : Number(sale.discount_value),
      paid_at_once: sale.paid_at_once === 'yes',
      payment_method:
        sale.paid_at_once === 'yes' && sale.payment_method !== '' ? sale.payment_method : null,
      note: sale.note === '' ? null : sale.note,
      items: sale.items.map((line) => ({
        product_id: line.product_id,
        kind: line.kind,
        quantity: line.quantity,
        unit_price: line.unit_price,
        // The cost of a stock item comes from its batches.
        unit_cost: line.kind === 'on_order' ? line.unit_cost : null,
      })),
    }),
  )

export type SaleFormValues = z.input<typeof saleSchema>
export type SaleFormData = z.output<typeof saleSchema>
export type SaleItemValues = SaleFormValues['items'][number]
