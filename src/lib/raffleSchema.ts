import { z } from 'zod'

export const MAX_RAFFLE_NAME = 60
export const MAX_PRIZE = 120
export const MAX_PARTICIPANT_NAME = 60

/** Takes the new raffle form's text values and returns what gets saved. */
export const raffleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre del sorteo.')
    .max(MAX_RAFFLE_NAME, `Usa ${MAX_RAFFLE_NAME} caracteres o menos.`),
  prize: z
    .string()
    .trim()
    .max(MAX_PRIZE, `Usa ${MAX_PRIZE} caracteres o menos.`)
    .transform((text) => (text === '' ? null : text)),
})

export type RaffleFormValues = z.input<typeof raffleSchema>
export type RaffleFormData = z.output<typeof raffleSchema>

/**
 * Names pasted one per line: trimmed, blank lines left out. `tooLong` counts
 * the lines over the limit.
 */
export function parseNameList(text: string) {
  const names = text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .filter((line) => line !== '')
  const tooLong = names.filter((name) => name.length > MAX_PARTICIPANT_NAME).length
  return { names, tooLong }
}

export const participantsText = (count: number) =>
  count === 1 ? '1 participante' : `${count} participantes`
