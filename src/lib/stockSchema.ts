import { z } from 'zod'
import { formatCLP } from './currency.ts'

// Column limit: integer.
export const MAX_QUANTITY = 2_147_483_647
// Column limit: integer, whole CLP.
export const MAX_UNIT_COST = 2_147_483_647

const QUANTITY_ERROR = `Usa un número entero entre 0 y ${new Intl.NumberFormat('es-CL').format(MAX_QUANTITY)}.`
const UNIT_COST_ERROR = `Usa un número entero entre 0 y ${formatCLP(MAX_UNIT_COST)}.`
const DATE_ERROR = 'Revisa la fecha: el año debe estar entre 2000 y 2100.'

function isQuantity(text: string) {
  return /^\d*$/.test(text) && Number(text) <= MAX_QUANTITY
}

/** Empty counts as 0. */
export const optionalQuantity = z
  .string()
  .trim()
  .refine(isQuantity, QUANTITY_ERROR)
  .transform(Number)

/** Empty means not set (`null`). */
export const optionalLimit = z
  .string()
  .trim()
  .refine(isQuantity, QUANTITY_ERROR)
  .transform((text) => (text === '' ? null : Number(text)))

/** Cost of one unit in whole CLP. Empty means not recorded (`null`). */
export const optionalUnitCost = z
  .string()
  .trim()
  .refine(
    (text) => /^\d*$/.test(text) && Number(text) <= MAX_UNIT_COST,
    UNIT_COST_ERROR,
  )
  .transform((text) => (text === '' ? null : Number(text)))

/** Empty means no date. The year range catches typos such as year 26. */
export const optionalDate = z
  .string()
  .refine((date) => date === '' || /^(20\d{2}|2100)-\d{2}-\d{2}$/.test(date), DATE_ERROR)

export const addStockSchema = z.object({
  quantity: z
    .string()
    .trim()
    .refine((text) => isQuantity(text) && Number(text) > 0, 'Escribe una cantidad mayor que 0.')
    .transform(Number),
  expiry_date: optionalDate,
  unit_cost: optionalUnitCost,
})

/** Correcting a batch: 0 is allowed, but it has to be written. */
export const batchCorrectionSchema = z.object({
  quantity: z
    .string()
    .trim()
    .min(1, 'Escribe la cantidad.')
    .pipe(optionalQuantity),
  expiry_date: optionalDate,
  unit_cost: optionalUnitCost,
})

export type BatchFormValues = z.input<typeof addStockSchema>
export type BatchFormData = z.output<typeof addStockSchema>
