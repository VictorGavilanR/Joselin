import { useId, type ReactNode } from 'react'

interface ReminderSectionProps {
  /** "Próximas", "Pasadas", "Pendientes" or "Pagados". */
  title: string
  /** How many there are, shown after the title. */
  count: number
  children: ReactNode
}

/** A bordered card with its title bar, holding one part of a reminder list. */
function ReminderSection({ title, count, children }: ReminderSectionProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="@container overflow-hidden rounded-xl border bg-card shadow-xs"
    >
      <h2
        id={titleId}
        className="flex min-h-14 items-center gap-2 border-b px-4 py-1.5 font-semibold"
      >
        {title}
        <span className="text-muted-foreground tabular-nums">({count})</span>
      </h2>
      {children}
    </section>
  )
}

export default ReminderSection
