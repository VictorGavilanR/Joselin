import { toast } from 'sonner'

export const OFFLINE_ERROR =
  'No hay conexión, así que no se guardó. Conéctate e inténtalo de nuevo.'

export const SESSION_ENDED_ERROR = 'Tu sesión terminó. Vuelve a iniciar sesión.'

/** The product was deleted elsewhere (another device or tab). */
export const PRODUCT_GONE_ERROR = 'Este producto ya no existe. Actualizamos la lista.'

/** The customer was changed elsewhere (another device or tab) and is gone. */
export const CUSTOMER_GONE_ERROR = 'Este cliente ya no existe. Actualizamos la lista.'

/** The meeting was deleted elsewhere (another device or tab). */
export const MEETING_GONE_ERROR = 'Esta reunión ya no existe. Actualizamos la lista.'

/** The payment reminder was deleted elsewhere (another device or tab). */
export const PAYMENT_GONE_ERROR = 'Este pago ya no existe. Actualizamos la lista.'

/** Stays until dismissed: the user has to check whether the change was saved. */
export function showUnconfirmedError(id: string, message: string) {
  toast.error(message, {
    id,
    duration: Infinity,
    action: { label: 'Entendido', onClick: () => {} },
  })
}
