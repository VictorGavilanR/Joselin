import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { STATUS_OPTIONS, type StatusFilter } from '../lib/productFilters.ts'

// Color of each state's dot: the same family as its badge in the list.
const DOTS: Record<StatusFilter, string> = {
  'sin-stock': 'bg-muted-foreground',
  'stock-bajo': 'bg-warning',
  'por-vencer': 'bg-warning',
  vencido: 'bg-destructive',
}

interface ProductStatusCardsProps {
  /** Products with each state, among all the active ones. */
  counts: Record<StatusFilter, number>
  selected: StatusFilter[]
  onToggle: (status: StatusFilter) => void
}

/**
 * The states that need attention, with how many products have each. Each card
 * toggles its state in the list filter; several combine (any of them). Wide
 * containers show cards; narrow ones a row of pills that scrolls sideways.
 */
function ProductStatusCards({ counts, selected, onToggle }: ProductStatusCardsProps) {
  return (
    <div className="@container">
      <div
        role="group"
        aria-label="Filtrar por estado"
        className="-mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 @2xl:mx-0 @2xl:my-0 @2xl:grid @2xl:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] @2xl:gap-3 @2xl:overflow-visible @2xl:px-0 @2xl:py-0"
      >
        {STATUS_OPTIONS.map(({ value, label }, index) => {
          const isPressed = selected.includes(value)
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isPressed}
              onClick={() => onToggle(value)}
              style={{ '--stagger': index } as CSSProperties}
              className={cn(
                'stagger flex min-h-11 shrink-0 animate-in items-center gap-2 rounded-full border bg-card px-4 text-sm font-medium whitespace-nowrap shadow-xs duration-300 ease-out fill-mode-both fade-in-0 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                'aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:hover:bg-primary-soft',
                '@2xl:relative @2xl:flex-col @2xl:items-start @2xl:gap-1 @2xl:rounded-xl @2xl:px-4 @2xl:py-3.5 @2xl:text-left',
              )}
            >
              <span className="flex items-center gap-2 @2xl:order-2">
                <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', DOTS[value])} />
                <span className="@2xl:text-muted-foreground">{label}</span>
              </span>
              <span className="font-bold tabular-nums @2xl:order-1 @2xl:text-2xl">{counts[value]}</span>
              {isPressed && (
                <Check
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary @2xl:absolute @2xl:top-3 @2xl:right-3 @2xl:size-5"
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default ProductStatusCards
