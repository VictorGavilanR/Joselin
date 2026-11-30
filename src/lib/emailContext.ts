import { createContext } from 'react'

/** Email of the signed-in user, for the routes under the router. */
export const EmailContext = createContext<string | undefined>(undefined)
