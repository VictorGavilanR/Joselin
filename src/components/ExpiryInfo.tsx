import { Badge } from '@/components/ui/badge'
import { expiryStatus, formatDate } from '../lib/date.ts'
import { BADGE_ENTER } from '../lib/motion.ts'

const badges = {
  expired: { text: 'Vencido', variant: 'destructive' },
  soon: { text: 'Por vencer', variant: 'warning' },
} as const

interface ExpiryInfoProps {
  date: string
  /** For places that already say that it is the expiry date. */
  prefixClassName?: string
  /**
   * One piece for a row of badges: "Por vencer · 12-03-2027" in the badge, or
   * "Vence 12-03-2027" as plain text when the date is fine.
   */
  isCompact?: boolean
}

/** Expiry date with its "Por vencer" or "Vencido" label. */
function ExpiryInfo({ date, prefixClassName, isCompact = false }: ExpiryInfoProps) {
  const status = expiryStatus(date)
  const badge = status === 'ok' ? null : badges[status]

  if (isCompact) {
    return badge ? (
      <Badge variant={badge.variant} className={`text-sm tabular-nums ${BADGE_ENTER}`}>
        {badge.text} · {formatDate(date)}
      </Badge>
    ) : (
      <span className="text-sm text-muted-foreground tabular-nums">Vence {formatDate(date)}</span>
    )
  }

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
      <span>
        <span className={prefixClassName}>Vence: </span>
        {formatDate(date)}
      </span>
      {badge && (
        <Badge variant={badge.variant} className={BADGE_ENTER}>
          {badge.text}
        </Badge>
      )}
    </span>
  )
}

export default ExpiryInfo
