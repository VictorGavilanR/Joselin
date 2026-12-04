import { toast } from 'sonner'

export const OFFLINE_ERROR =
  'No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo.'

export const NO_SESSION_ERROR = 'Tu sesión terminó. Vuelve a iniciar sesión.'

/** Stays until dismissed: the user has to check whether the change was saved. */
export function showUnconfirmedError(id: string, message: string) {
  toast.error(message, {
    id,
    duration: Infinity,
    action: { label: 'Entendido', onClick: () => {} },
  })
}
