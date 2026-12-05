import type { LucideIcon } from 'lucide-react'
import { Empty, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { cn } from '@/lib/utils'

/** Message of a list with nothing to show: empty, or nothing matches. */
function EmptyList({
  icon: Icon,
  children,
  className,
}: {
  icon: LucideIcon
  children: string
  className?: string
}) {
  return (
    <Empty
      className={cn(
        'flex-none animate-in border border-secondary bg-card py-12 duration-300 ease-out fade-in-0',
        className,
      )}
    >
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-14 rounded-full text-primary">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <p className="text-base font-medium">{children}</p>
      </EmptyHeader>
    </Empty>
  )
}

export default EmptyList
