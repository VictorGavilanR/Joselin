const RANGE = 2 ** 32

function randomUint32() {
  const buffer = new Uint32Array(1)
  crypto.getRandomValues(buffer)
  return buffer[0]
}

/**
 * A uniform whole number from 0 to `n - 1`, from the browser's secure random
 * source. Values in the incomplete last block are drawn again, so no index is
 * more likely than another (no modulo bias).
 */
export function randomIndex(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > RANGE) {
    throw new RangeError(`randomIndex needs a whole number from 1 to 2^32, got ${n}`)
  }
  const limit = RANGE - (RANGE % n)
  for (;;) {
    const value = randomUint32()
    if (value < limit) return value % n
  }
}

/** A uniform number in [0, 1), from the browser's secure random source. */
export function randomFloat() {
  return randomUint32() / RANGE
}
