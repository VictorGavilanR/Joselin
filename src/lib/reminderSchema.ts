import { z } from 'zod'
import type { PaymentBrand } from '../types/reminder.ts'
import { formatCLP } from './currency.ts'

// Column limits, checked by the database too.
export const MAX_TITLE = 120
export const MAX_REMINDER_NOTE = 1000
// Column limit: integer, whole CLP.
export const MAX_TOTAL = 2_147_483_647

const DATE_FORMAT = /^(20\d{2}|2100)-\d{2}-\d{2}$/
const DATE_RANGE_ERROR = 'Revisa la fecha: el año debe estar entre 2000 y 2100.'

/** Error of a date input with a half-typed value, which reports it as empty. */
export const INCOMPLETE_DATE_ERROR = 'La fecha está incompleta. Complétala.'

/** A required date. The year range catches typos such as year 26. */
function requiredDate(emptyMessage: string) {
  return z
    .string()
    .min(1, emptyMessage)
    .refine((date) => DATE_FORMAT.test(date), DATE_RANGE_ERROR)
}

/** Trimmed text; empty means not set (`null`). */
const optionalNote = z
  .string()
  .trim()
  .max(MAX_REMINDER_NOTE, `Usa ${MAX_REMINDER_NOTE} caracteres o menos.`)
  .transform((text) => (text === '' ? null : text))

/** Takes the meeting form's text values and returns what gets saved. */
export const meetingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Escribe el título.')
    .max(MAX_TITLE, `Usa ${MAX_TITLE} caracteres o menos.`),
  meeting_date: requiredDate('Elige la fecha.'),
  meeting_time: z.string().regex(/^\d{2}:\d{2}$/, 'Elige la hora.'),
  note: optionalNote,
})

export type MeetingFormValues = z.input<typeof meetingSchema>
export type MeetingFormData = z.output<typeof meetingSchema>

/** Takes the payment form's text values and returns what gets saved. */
export const paymentReminderSchema = z.object({
  // The select starts empty, so the form holds plain text.
  brand: z
    .string()
    .refine((brand): brand is PaymentBrand => brand === 'natura' || brand === 'esika', 'Elige la marca.'),
  total: z
    .string()
    .trim()
    .min(1, 'Escribe el total.')
    .refine(
      (text) => /^\d+$/.test(text) && Number(text) <= MAX_TOTAL,
      `Usa un número entero entre 0 y ${formatCLP(MAX_TOTAL)}.`,
    )
    .transform(Number),
  due_date: requiredDate('Elige la fecha de pago.'),
  note: optionalNote,
})

export type PaymentReminderFormValues = z.input<typeof paymentReminderSchema>
export type PaymentReminderFormData = z.output<typeof paymentReminderSchema>
