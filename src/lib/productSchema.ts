import { z } from 'zod'
import { formatCLP } from './currency.ts'
import { optionalDate, optionalLimit, optionalQuantity } from './stockSchema.ts'

// Column limit: numeric(12, 2) for prices (whole CLP here).
export const MAX_PRICE = 9_999_999_999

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
 * Takes the form's text values and returns what gets saved. `stock_quantity` and
 * `expiry_date` describe the first batch and are only filled in on creation.
 */
export const productSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre.'),
  brand_id: z.string().min(1, 'Elige una marca.'),
  category_id: z.string(),
  sale_price: z
    .string()
    .trim()
    .min(1, 'Escribe el precio de venta.')
    .pipe(wholeNumber(MAX_PRICE, PRICE_ERROR)),
  purchase_price: wholeNumber(MAX_PRICE, PRICE_ERROR),
  /** Low-stock alert threshold; empty means no alert. */
  min_stock: optionalLimit,
  stock_quantity: optionalQuantity,
  expiry_date: optionalDate,
  description: z.string().trim(),
}).refine((data) => !data.expiry_date || data.stock_quantity > 0, {
  path: ['stock_quantity'],
  message: 'Escribe la cantidad para guardar la fecha de vencimiento.',
})

export type ProductFormValues = z.input<typeof productSchema>
export type ProductFormData = z.output<typeof productSchema>
