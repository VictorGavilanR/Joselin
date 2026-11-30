import { WifiOff } from 'lucide-react'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'

function OfflineNotice() {
  const isOnline = useOnlineStatus()

  if (isOnline) return null

  return (
    <Alert variant="warning" role="status">
      <WifiOff aria-hidden="true" />
      <AlertTitle>Sin conexión. No se pueden guardar cambios.</AlertTitle>
    </Alert>
  )
}

export default OfflineNotice
