import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { RaffleStorageError } from '../lib/raffleStorage.ts'

const MESSAGES = {
  read: 'No se pudieron leer los sorteos guardados en este dispositivo.',
  write: 'No se pudo guardar en este dispositivo. Los cambios se perderán al cerrar la app.',
} as const

/** Inline notice when the device's storage fails. */
function RaffleStorageAlert({ error }: { error: RaffleStorageError }) {
  if (!error) return null
  return (
    <Alert variant="destructive" role="alert">
      <CircleAlert aria-hidden="true" />
      <AlertDescription>{MESSAGES[error]}</AlertDescription>
    </Alert>
  )
}

export default RaffleStorageAlert
