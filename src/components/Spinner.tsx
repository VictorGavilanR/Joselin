import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Turning icon for anything that is loading or being saved. Decorative. */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden="true" className={cn('size-4 animate-spin', className)} />
}

interface LoadingStatusProps {
  /** What is loading, such as "Cargando productos…". */
  label: string
  className?: string
  /** Placeholders shaped like the content, under the label. */
  children?: ReactNode
}

/** A loading area: a spinner with its label, announced to screen readers. */
export function LoadingStatus({ label, className, children }: LoadingStatusProps) {
  return (
    <div role="status" className={cn('flex flex-col gap-3', className)}>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner className="text-primary" />
        {label}
      </p>
      {children}
    </div>
  )
}
