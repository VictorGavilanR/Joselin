import { randomFloat, randomIndex } from './random.ts'

// Geometry of the raffle wheel. Sector `i` of `n` spans
// [i * 360 / n, (i + 1) * 360 / n) degrees, measured clockwise from the top.
// The wheel is rotated clockwise by `rotation` degrees and the pointer is fixed
// at the top, so the wheel angle under the pointer is (360 - rotation mod 360).

const MIN_TURNS = 5
const MAX_TURNS = 8
/** Share of a sector's half width the landing point may move from its center. */
const LANDING_SPREAD = 0.6

const mod360 = (angle: number) => ((angle % 360) + 360) % 360

/** The index of the sector under the pointer for a rotation. */
export function sectorAtPointer(rotation: number, count: number) {
  if (count < 1) return -1
  const angle = mod360(360 - mod360(rotation))
  return Math.min(Math.floor(angle / (360 / count)), count - 1)
}

/**
 * The rotation that ends with the pointer inside the winner's sector, a few
 * full turns forward from the current one. The point is the sector's center
 * moved at random up to 60% of the way to either edge, so it never lands on a
 * border.
 */
export function landingRotation(current: number, winner: number, count: number) {
  const sector = 360 / count
  const offset = (randomFloat() * 2 - 1) * (sector / 2) * LANDING_SPREAD
  const target = winner * sector + sector / 2 + offset
  // The rotation (mod 360) that puts `target` under the pointer.
  const wanted = mod360(360 - target)
  const forward = mod360(wanted - mod360(current))
  const turns = MIN_TURNS + randomIndex(MAX_TURNS - MIN_TURNS + 1)
  return current + turns * 360 + forward
}

/** A point on a circle, `angle` degrees clockwise from the top. */
export function pointOnCircle(cx: number, cy: number, radius: number, angle: number) {
  const radians = (angle * Math.PI) / 180
  return { x: cx + radius * Math.sin(radians), y: cy - radius * Math.cos(radians) }
}
