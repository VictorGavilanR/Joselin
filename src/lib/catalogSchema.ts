import { z } from 'zod'

// Same limit as the database checks (20261130000011_manage_brands_and_categories.sql).
export const MAX_CATALOG_NAME_LENGTH = 60

/** Name of a brand or a category. */
export const catalogNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre.')
    .max(MAX_CATALOG_NAME_LENGTH, `Usa ${MAX_CATALOG_NAME_LENGTH} caracteres o menos.`),
})

export type CatalogNameValues = z.input<typeof catalogNameSchema>
export type CatalogNameData = z.output<typeof catalogNameSchema>
