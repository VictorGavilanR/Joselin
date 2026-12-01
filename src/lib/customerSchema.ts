import { z } from 'zod'

// Column limits, checked by the database too.
export const MAX_NAME = 120
export const MAX_PHONE = 30
export const MAX_ADDRESS = 200
export const MAX_NOTE = 500

/** Chilean mobile prefix the phone field starts with. */
export const PHONE_PREFIX = '+569'
/** Digits typed after the prefix. */
export const PHONE_DIGITS = 8

/** The digits after the prefix of a saved phone, for the form. */
export function phoneDigits(phone: string | null) {
  const digits = (phone ?? '').replace(/\D/g, '')
  const withoutPrefix = digits.startsWith('569') ? digits.slice(3) : digits
  return withoutPrefix.slice(-PHONE_DIGITS)
}

/** Trimmed text; empty means not set (`null`). */
function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Usa ${max} caracteres o menos.`)
    .transform((text) => (text === '' ? null : text))
}

/** Takes the form's text values and returns what gets saved. */
export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre.')
    .max(MAX_NAME, `Usa ${MAX_NAME} caracteres o menos.`),
  // The form holds only the PHONE_DIGITS digits after the fixed prefix.
  phone: z
    .string()
    .trim()
    .refine(
      (digits) => digits === '' || new RegExp(`^\\d{${PHONE_DIGITS}}$`).test(digits),
      `Escribe los ${PHONE_DIGITS} números después de ${PHONE_PREFIX}.`,
    )
    .transform((digits) => (digits === '' ? null : `${PHONE_PREFIX} ${digits}`)),
  address: optionalText(MAX_ADDRESS),
  note: optionalText(MAX_NOTE),
})

export type CustomerFormValues = z.input<typeof customerSchema>
export type CustomerFormData = z.output<typeof customerSchema>
