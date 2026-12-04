export const SAVE_TIMEOUT_MS = 15_000

/**
 * `saved`: the server confirmed the write.
 * `rejected`: the server answered that nothing was written.
 * `unconfirmed`: no usable answer, so the write may or may not have happened.
 */
export type SaveResult = 'saved' | 'rejected' | 'unconfirmed'

/**
 * `not-found`: the record no longer exists (or the user cannot see it).
 * `no-session`: the session ended, so the server refused the write.
 */
export type RecordError = 'not-found' | 'no-session'

/** A write on one record, with the refusals that get their own message. */
export type WriteResult = SaveResult | RecordError

// PostgREST: `single` found no row (PGRST116), and the function raised
// `no_data_found` (P0002, from `delete_product`).
const NOT_FOUND_CODES = ['PGRST116', 'P0002']
// PostgREST: missing or expired token (JWT).
const NO_SESSION_CODES = ['PGRST301', 'PGRST302', 'PGRST303']

/** Answers that deserve their own message, or `undefined` for the rest. */
export function toRecordError({
  error,
  status,
}: {
  error: { code?: string } | null
  status: number
}): RecordError | undefined {
  if (!error) return undefined
  if (status === 401 || (error.code && NO_SESSION_CODES.includes(error.code))) return 'no-session'
  if (error.code && NOT_FOUND_CODES.includes(error.code)) return 'not-found'
  return undefined
}

export function toSaveResult({
  error,
  status,
}: {
  error: unknown
  status: number
}): SaveResult {
  if (!error) return 'saved'
  // Status 0 means the request failed or timed out before a response arrived.
  return status === 0 || status >= 500 ? 'unconfirmed' : 'rejected'
}
