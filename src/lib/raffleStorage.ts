import { z } from 'zod'
import type { Participant, Raffle } from '../types/raffle.ts'

// Raffles are kept only on this device, in localStorage. Nothing reaches the
// server, so they work offline and are not shared between devices.

export const RAFFLES_KEY = 'joselin:raffles'

const participantSchema = z.object({ id: z.string(), name: z.string() })
const raffleSchema = z.object({
  id: z.string(),
  name: z.string(),
  prize: z.string().nullable(),
  participants: z.array(participantSchema),
  winners: z.array(z.object({ id: z.string(), name: z.string(), wonAt: z.string() })),
  createdAt: z.string(),
})
const storedSchema = z.object({ version: z.literal(1), raffles: z.array(raffleSchema) })

/**
 * `read`: what was stored could not be understood; `write`: storage is blocked
 * or full, so changes last only for this visit.
 */
export type RaffleStorageError = 'read' | 'write' | null

export interface RaffleSnapshot {
  raffles: Raffle[]
  error: RaffleStorageError
}

function read(): RaffleSnapshot {
  let raw: string | null
  try {
    raw = localStorage.getItem(RAFFLES_KEY)
  } catch {
    return { raffles: [], error: 'write' }
  }
  if (raw === null) return { raffles: [], error: null }
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw))
    if (parsed.success) return { raffles: parsed.data.raffles, error: null }
  } catch {
    // Not JSON: handled as unreadable below.
  }
  return { raffles: [], error: 'read' }
}

let snapshot: RaffleSnapshot | null = null
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

/** The current raffles; the same object until something changes. */
export function getRaffleSnapshot() {
  snapshot ??= read()
  return snapshot
}

/** Listens to changes, here and in other tabs of the app. */
export function subscribeToRaffles(listener: () => void) {
  function onStorage(event: StorageEvent) {
    // `key` is null when another tab clears the whole storage.
    if (event.key !== RAFFLES_KEY && event.key !== null) return
    snapshot = read()
    notify()
  }

  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

/** Saves the list. When storage fails, the change still holds for this visit. */
function write(raffles: Raffle[]) {
  let error: RaffleStorageError = null
  try {
    localStorage.setItem(RAFFLES_KEY, JSON.stringify({ version: 1, raffles }))
  } catch {
    error = 'write'
  }
  snapshot = { raffles, error }
  notify()
}

export const newId = () => crypto.randomUUID()

export function createRaffle(fields: { name: string; prize: string | null }): Raffle {
  const raffle: Raffle = {
    id: newId(),
    name: fields.name,
    prize: fields.prize,
    participants: [],
    winners: [],
    createdAt: new Date().toISOString(),
  }
  write([raffle, ...getRaffleSnapshot().raffles])
  return raffle
}

/** Changes one raffle; does nothing when it no longer exists. */
export function updateRaffle(id: string, change: (raffle: Raffle) => Raffle) {
  const { raffles } = getRaffleSnapshot()
  if (!raffles.some((raffle) => raffle.id === id)) return
  write(raffles.map((raffle) => (raffle.id === id ? change(raffle) : raffle)))
}

export function deleteRaffle(id: string) {
  write(getRaffleSnapshot().raffles.filter((raffle) => raffle.id !== id))
}

export function toParticipants(names: string[]): Participant[] {
  return names.map((name) => ({ id: newId(), name }))
}
