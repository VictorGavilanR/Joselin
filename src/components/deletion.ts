import { deleteMeeting, deletePaymentReminder } from '../services/reminders.ts'
import type { WriteResult } from '../services/saveResult.ts'
import { MEETING_GONE_ERROR, PAYMENT_GONE_ERROR } from './saveFeedback.ts'

/**
 * A record that nothing depends on, so it can be deleted for good, with its
 * texts. Products have their own dialog (`DeleteDialog`): they may be in use.
 */
export interface DeletionSubject {
  /** Keeps toast ids apart between kinds of records. */
  kind: string
  remove: (id: string) => Promise<WriteResult>
  dialogTitle: string
  dialogDescription: (name: string) => string
  saved: string
  rejected: string
  unconfirmed: string
  /** The record no longer exists (deleted elsewhere). */
  notFound: string
}

export const MEETING_DELETION: DeletionSubject = {
  kind: 'meeting',
  remove: deleteMeeting,
  dialogTitle: '¿Eliminar esta reunión?',
  dialogDescription: (name) => `«${name}» se borrará para siempre. No se puede deshacer.`,
  saved: 'Reunión eliminada',
  rejected: 'No se pudo eliminar la reunión. Inténtalo de nuevo.',
  unconfirmed:
    'No pudimos confirmar que se eliminó. Revisa tu conexión y la lista de reuniones antes de intentarlo de nuevo.',
  notFound: MEETING_GONE_ERROR,
}

export const PAYMENT_DELETION: DeletionSubject = {
  kind: 'payment',
  remove: deletePaymentReminder,
  dialogTitle: '¿Eliminar este pago?',
  dialogDescription: (name) => `«${name}» se borrará para siempre. No se puede deshacer.`,
  saved: 'Pago eliminado',
  rejected: 'No se pudo eliminar el pago. Inténtalo de nuevo.',
  unconfirmed:
    'No pudimos confirmar que se eliminó. Revisa tu conexión y la lista de pagos antes de intentarlo de nuevo.',
  notFound: PAYMENT_GONE_ERROR,
}
