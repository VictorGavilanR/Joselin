import { z } from 'zod'
import { formatCLP } from './currency.ts'

// Column limits: numeric(12, 2) for prices (whole CLP here) and integer for stock.
export const MAX_PRICE = 9_999_999_999
const MAX_QUANTITY = 2_147_483_647

const PRICE_ERROR = `Usa un número entero entre 0 y ${formatCLP(MAX_PRICE)}.`
const QUANTITY_ERROR = 'Usa un número entero de 0 o más, sin puntos.'

/** Empty counts as 0; otherwise only a whole number within range. */
function wholeNumber(max: number, message: string) {
  return z
    .string()
    .trim()
    .refine((text) => /^\d*$/.test(text) && Number(text) <= max, message)
    .transform(Number)
}

/** Takes the form's text values and returns what gets saved. */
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
  stock_quantity: wholeNumber(MAX_QUANTITY, QUANTITY_ERROR),
  description: z.string().trim(),
})

export type ProductFormValues = z.input<typeof productSchema>
export type ProductFormData = z.output<typeof productSchema>
