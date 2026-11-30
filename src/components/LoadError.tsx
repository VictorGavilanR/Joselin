import { errorBoxClass, secondaryButtonClass } from './classNames.ts'

interface LoadErrorProps {
  message: string
  onRetry: () => void
}

function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div className="flex flex-col gap-3">
      <p role="alert" className={errorBoxClass}>
        {message} Revisa tu conexión e inténtalo de nuevo.
      </p>
      <button type="button" onClick={onRetry} className={secondaryButtonClass}>
        Reintentar
      </button>
    </div>
  )
}

export default LoadError
