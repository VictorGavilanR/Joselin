/** One entry on the wheel. The same name may appear more than once. */
export interface Participant {
  id: string
  name: string
}

export interface Winner {
  id: string
  name: string
  /** ISO timestamp of the spin. */
  wonAt: string
}

/** A raffle kept only on this device. */
export interface Raffle {
  id: string
  name: string
  prize: string | null
  participants: Participant[]
  /** Newest first. */
  winners: Winner[]
  /** ISO timestamp. */
  createdAt: string
}
