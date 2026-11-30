import { expiryStatus, formatDate } from '../lib/date.ts'

// The warning color is only used as background and border, never for the text.
const badges = {
  expired: { text: 'Vencido', className: 'border-red-800 bg-red-50 text-red-800' },
  soon: { text: 'Vence pronto', className: 'border-warning bg-warning/20' },
}

/** Expiry date with its "Vence pronto" or "Vencido" label. */
function ExpiryInfo({ date }: { date: string }) {
  const status = expiryStatus(date)
  const badge = status === 'ok' ? null : badges[status]

  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      Vence: {formatDate(date)}
      {badge && (
        <span className={`rounded-full border px-2 font-medium ${badge.className}`}>
          {badge.text}
        </span>
      )}
    </span>
  )
}

export default ExpiryInfo
