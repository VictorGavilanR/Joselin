import { ChevronDown, FilterX } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Bar above a list's rows: how many there are, and "Quitar filtros". */
export function ListCountBar({
  count,
  onClear,
}: {
  /** "40 productos", or "12 de 40 productos" while filtered. */
  count: string
  /** Shows "Quitar filtros" while something is filtered. */
  onClear?: () => void
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-2 border-b px-4 py-1.5">
      {/* Always rendered, so screen readers hear each change of the count. */}
      <p aria-live="polite" className="font-semibold">
        {count}
      </p>
      {onClear && (
        <Button variant="ghost" onClick={onClear} className="-mr-2 gap-1.5 px-2 text-primary">
          <FilterX aria-hidden="true" />
          Quitar filtros
        </Button>
      )}
    </div>
  )
}

/** "Mostrar más (quedan N)" at the end of a long list, if any are left. */
export function ShowMoreButton({ remaining, onClick }: { remaining: number; onClick: () => void }) {
  if (remaining <= 0) return null

  return (
    <div className="flex justify-center border-t p-4">
      <Button variant="outline" size="lg" onClick={onClick}>
        <ChevronDown aria-hidden="true" />
        Mostrar más (quedan {remaining})
      </Button>
    </div>
  )
}
