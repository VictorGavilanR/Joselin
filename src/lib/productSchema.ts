import { z } from 'zod'
import { formatCLP } from './currency.ts'
import {
  optionalDate,
  optionalLimit,
  optionalQuantity,
  optionalUnitCost,
} from './stockSchema.ts'

// Column limit: numeric(12, 2) for prices (whole CLP here).
export const MAX_PRICE = 9_999_999_999

// Same limits as the database checks (20261130000010_add_product_name_rules.sql).
export const MAX_NAME_LENGTH = 120
export const MAX_DESCRIPTION_LENGTH = 1000

const PRICE_ERROR = `Usa un número entero entre 0 y ${formatCLP(MAX_PRICE)}.`

/** Empty counts as 0; otherwise only a whole number within range. */
function wholeNumber(max: number, message: string) {
  return z
    .string()
    .trim()
    .refine((text) => /^\d*$/.test(text) && Number(text) <= max, message)
    .transform(Number)
}

/**
 * Takes the form's text values and returns what gets saved. `stock_quantity`,
 * `expiry_date` and `unit_cost` describe the first batch and are only filled in
 * on creation.
 */
export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre.')
    .max(MAX_NAME_LENGTH, `Usa ${MAX_NAME_LENGTH} caracteres o menos.`),
  brand_id: z.string().min(1, 'Elige una marca.'),
  category_id: z.string(),
  sale_price: z
    .string()
    .trim()
    .min(1, 'Escribe el precio de venta por unidad.')
    .pipe(wholeNumber(MAX_PRICE, PRICE_ERROR)),
  /** Low-stock alert threshold; empty means no alert. */
  min_stock: optionalLimit,
  stock_quantity: optionalQuantity,
  expiry_date: optionalDate,
  unit_cost: optionalUnitCost,
  description: z
    .string()
    .trim()
    .max(MAX_DESCRIPTION_LENGTH, `Usa ${MAX_DESCRIPTION_LENGTH} caracteres o menos.`),
}).superRefine((data, context) => {
  // Without units there is no batch to keep the date or the cost in.
  if (data.stock_quantity > 0) return
  const missing = [
    data.expiry_date && 'la fecha de vencimiento',
    data.unit_cost !== null && 'el costo de compra por unidad',
  ].filter(Boolean)
  if (missing.length === 0) return
  context.addIssue({
    code: 'custom',
    path: ['stock_quantity'],
    message: `Escribe el stock inicial para guardar ${missing.join(' y ')}.`,
  })
})

export type ProductFormValues = z.input<typeof productSchema>
export type ProductFormData = z.output<typeof productSchema>
