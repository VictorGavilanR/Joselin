import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'

function OfflineNotice() {
  const isOnline = useOnlineStatus()

  if (isOnline) return null

  return (
    <p role="status" className="rounded-lg border-2 border-warning bg-white p-3 font-medium">
      Sin conexión. No se pueden guardar cambios.
    </p>
  )
}

export default OfflineNotice
