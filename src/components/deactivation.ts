import { setCustomerActive } from '../services/customers.ts'
import { setProductActive } from '../services/products.ts'
import type { ProductError, SaveResult } from '../services/saveResult.ts'
import { PRODUCT_GONE_ERROR } from './saveFeedback.ts'

/** What can be deactivated, with its texts. */
export interface DeactivationSubject {
  /** Keeps toast ids apart between kinds of records. */
  kind: string
  setActive: (id: string, isActive: boolean) => Promise<SaveResult | ProductError>
  dialogTitle: string
  dialogDescription: (name: string) => string
  saved: string
  rejected: string
  unconfirmed: string
  /** The record no longer exists; only reported for products for now. */
  notFound: string
  /** Shown in the dialog while there is no connection. */
  offline: string
  /** Section of the edit page. */
  sectionText: string
  buttonLabel: string
}

export const PRODUCT_DEACTIVATION: DeactivationSubject = {
  kind: 'product',
  setActive: setProductActive,
  dialogTitle: '¿Desactivar este producto?',
  dialogDescription: (name) =>
    `«${name}» ya no aparecerá en la lista de productos, el inicio ni las notificaciones. Puedes reactivarlo en Desactivados.`,
  saved: 'Producto desactivado',
  rejected: 'No se pudo desactivar el producto. Inténtalo de nuevo.',
  unconfirmed:
    'No pudimos confirmar que se desactivó. Revisa tu conexión y la lista de productos antes de intentarlo de nuevo.',
  notFound: PRODUCT_GONE_ERROR,
  offline: 'Sin conexión. Conéctate para desactivarlo.',
  sectionText: 'Si ya no vendes este producto, puedes dejar de mostrarlo. No se borra.',
  buttonLabel: 'Desactivar producto',
}

export const CUSTOMER_DEACTIVATION: DeactivationSubject = {
  kind: 'customer',
  setActive: setCustomerActive,
  dialogTitle: '¿Desactivar esta clienta?',
  dialogDescription: (name) =>
    `«${name}» ya no aparecerá en la lista de clientas. Puedes reactivarla en Clientas desactivadas.`,
  saved: 'Clienta desactivada',
  rejected: 'No se pudo desactivar a la clienta. Inténtalo de nuevo.',
  unconfirmed:
    'No pudimos confirmar que se desactivó. Revisa tu conexión y la lista de clientas antes de intentarlo de nuevo.',
  notFound: 'Esta clienta ya no existe. Actualizamos la lista.',
  offline: 'Sin conexión. Conéctate para desactivarla.',
  sectionText: 'Si ya no le vendes a esta clienta, puedes dejar de mostrarla. No se borra.',
  buttonLabel: 'Desactivar clienta',
}
