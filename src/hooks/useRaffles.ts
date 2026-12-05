import { useSyncExternalStore } from 'react'
import { getRaffleSnapshot, subscribeToRaffles } from '../lib/raffleStorage.ts'

/** The raffles stored on this device, kept in sync with other tabs. */
export function useRaffles() {
  return useSyncExternalStore(subscribeToRaffles, getRaffleSnapshot)
}
