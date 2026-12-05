import {
  Bell,
  BellOff,
  CalendarClock,
  CalendarDays,
  CalendarX,
  PackageMinus,
  PackageX,
  Wallet,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { useLoad } from '../hooks/useLoad.ts'
import { formatCLP } from '../lib/currency.ts'
import { formatDate } from '../lib/date.ts'
import {
  getNotifications,
  getReminderNotifications,
  type Notification,
} from '../lib/notifications.ts'
import { brandLabel, shortTime } from '../lib/reminderStatus.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import type { Meeting, PaymentReminder } from '../types/reminder.ts'
import ExpiryInfo from './ExpiryInfo.tsx'
import LoadError from './LoadError.tsx'
import { LoadingStatus } from './Spinner.tsx'

const icons = {
  expired: { Icon: CalendarX, className: 'bg-destructive/10 text-destructive' },
  soon: { Icon: CalendarClock, className: 'bg-warning/20 text-foreground' },
  'out-of-stock': { Icon: PackageX, className: 'bg-muted text-primary' },
  'low-stock': { Icon: PackageMinus, className: 'bg-warning/20 text-foreground' },
  'meeting-today': { Icon: CalendarDays, className: 'bg-accent text-accent-foreground' },
  'payment-overdue': { Icon: Wallet, className: 'bg-destructive/10 text-destructive' },
  'payment-soon': { Icon: Wallet, className: 'bg-warning/20 text-foreground' },
}

/** Where a notice leads. */
function linkOf(notification: Notification) {
  if ('product' in notification) return paths.product(notification.product.id)
  if ('meeting' in notification) return paths.meeting(notification.meeting.id)
  return paths.payment(notification.payment.id)
}

/** First line of a notice. */
function titleOf(notification: Notification) {
  if ('product' in notification) return notification.product.name
  if ('meeting' in notification) return notification.meeting.title
  return `Pago ${brandLabel(notification.payment.brand)} · ${formatCLP(notification.payment.total)}`
}

function NotificationDetail({ notification }: { notification: Notification }) {
  switch (notification.kind) {
    case 'out-of-stock':
      return <span className="text-sm text-muted-foreground">Sin stock</span>
    case 'low-stock':
      return (
        <span className="text-sm text-muted-foreground tabular-nums">
          Stock bajo: quedan {notification.product.stock_quantity}
        </span>
      )
    case 'expired':
    case 'soon':
      return <ExpiryInfo date={notification.date} />
    case 'meeting-today':
      return (
        <span className="text-sm text-muted-foreground tabular-nums">
          Reunión hoy a las {shortTime(notification.meeting.meeting_time)}
        </span>
      )
    case 'payment-overdue':
    case 'payment-soon':
      return (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
          Fecha de pago: {formatDate(notification.payment.due_date)}
          <Badge variant={notification.kind === 'payment-overdue' ? 'destructive' : 'warning'}>
            {notification.kind === 'payment-overdue' ? 'Atrasado' : 'Vence pronto'}
          </Badge>
        </span>
      )
  }
}

type Loaded<T> = ReturnType<typeof useLoad<T>>

interface NotificationsMenuProps {
  products: Loaded<ProductWithNames[]>
  meetings: Loaded<Meeting[]>
  payments: Loaded<PaymentReminder[]>
}

function NotificationsMenu({ products, meetings, payments }: NotificationsMenuProps) {
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  // After following a link the focus belongs to the new page, not to the bell.
  const isLeaving = useRef(false)

  const sources = [products, meetings, payments]
  const isLoading = sources.some(({ state }) => state.status === 'loading')
  const failed = sources.filter(({ state }) => state.status === 'error')

  // Reminders first: they have a date and time to keep.
  const notifications: Notification[] = [
    ...getReminderNotifications(
      meetings.state.status === 'ready' ? meetings.state.data : [],
      payments.state.status === 'ready' ? payments.state.data : [],
    ),
    ...(products.state.status === 'ready' ? getNotifications(products.state.data) : []),
  ]
  const count = notifications.length

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen) isLeaving.current = false
        setIsOpen(nextOpen)
      }}
    >
      <PopoverTrigger
        aria-label={count > 0 ? `Notificaciones (${count})` : 'Notificaciones'}
        render={<Button variant="ghost" size="icon" className="relative text-primary" />}
      >
        <Bell aria-hidden="true" className="size-5" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs leading-5 font-semibold text-primary-foreground ring-2 ring-card"
          >
            {count > 99 ? '99+' : count}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Notificaciones"
        finalFocus={() => !isLeaving.current}
        className="max-h-[min(70dvh,var(--available-height))] w-88 max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto p-3"
      >
        <h2 className="px-1 text-lg font-semibold">Notificaciones</h2>

        {isLoading && count === 0 && (
          <LoadingStatus label="Cargando notificaciones…" className="gap-2 px-1">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </LoadingStatus>
        )}

        {failed.length > 0 && (
          <LoadError
            message="No se pudieron cargar todas las notificaciones."
            onRetry={() => failed.forEach((source) => source.retry())}
          />
        )}

        {!isLoading && failed.length === 0 && count === 0 && (
          <p className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
            <BellOff aria-hidden="true" className="size-6" />
            No tienes notificaciones.
          </p>
        )}

        {count > 0 && (
          <ul className="flex animate-in flex-col gap-1 duration-200 fade-in-0">
            {notifications.map((notification) => {
              const { Icon, className } = icons[notification.kind]
              const to = linkOf(notification)

              return (
                <li key={notification.id}>
                  <Link
                    to={to}
                    onClick={() => {
                      isLeaving.current = to !== pathname
                      setIsOpen(false)
                    }}
                    className="flex w-full items-start gap-3 rounded-lg p-2 text-left hover:bg-muted"
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${className}`}
                    >
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-semibold break-words">{titleOf(notification)}</span>
                      <NotificationDetail notification={notification} />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}

export default NotificationsMenu
