import { createContext } from 'react'

export interface SignedInUser {
  id: string
  email: string | undefined
  /** Current profile photo in Storage; `null` shows the logo. */
  avatarPath: string | null
}

/** The signed-in user, for the routes under the router. */
export const UserContext = createContext<SignedInUser | null>(null)
