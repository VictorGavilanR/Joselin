import { CircleAlert, RotateCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

interface LoadErrorProps {
  message: string
  onRetry: () => void
}

function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div className="flex flex-col gap-3">
      <Alert variant="destructive">
        <CircleAlert aria-hidden="true" />
        <AlertDescription>{message} Revisa tu conexión e inténtalo de nuevo.</AlertDescription>
      </Alert>
      <Button variant="outline" onClick={onRetry} className="sm:self-start">
        <RotateCw aria-hidden="true" />
        Reintentar
      </Button>
    </div>
  )
}

export default LoadError
