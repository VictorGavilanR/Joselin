export const SAVE_TIMEOUT_MS = 15_000

/**
 * `saved`: the server confirmed the write.
 * `rejected`: the server answered that nothing was written.
 * `unconfirmed`: no usable answer, so the write may or may not have happened.
 */
export type SaveResult = 'saved' | 'rejected' | 'unconfirmed'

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
