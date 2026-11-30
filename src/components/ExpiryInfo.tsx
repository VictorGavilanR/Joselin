import { Badge } from '@/components/ui/badge'
import { expiryStatus, formatDate } from '../lib/date.ts'

const badges = {
  expired: { text: 'Vencido', variant: 'destructive' },
  soon: { text: 'Vence pronto', variant: 'warning' },
} as const

/** Expiry date with its "Vence pronto" or "Vencido" label. */
function ExpiryInfo({ date }: { date: string }) {
  const status = expiryStatus(date)
  const badge = status === 'ok' ? null : badges[status]

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
      Vence: {formatDate(date)}
      {badge && <Badge variant={badge.variant}>{badge.text}</Badge>}
    </span>
  )
}

export default ExpiryInfo
