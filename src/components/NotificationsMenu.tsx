import { Bell, BellOff, CalendarClock, CalendarX, PackageMinus, PackageX } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { LoadState } from '../hooks/useLoad.ts'
import { getNotifications } from '../lib/notifications.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'
import LoadError from './LoadError.tsx'
import { LoadingStatus } from './Spinner.tsx'

const icons = {
  expired: { Icon: CalendarX, className: 'bg-destructive/10 text-destructive' },
  soon: { Icon: CalendarClock, className: 'bg-warning/20 text-foreground' },
  'out-of-stock': { Icon: PackageX, className: 'bg-muted text-primary' },
  'low-stock': { Icon: PackageMinus, className: 'bg-warning/20 text-foreground' },
}

interface NotificationsMenuProps {
  products: LoadState<ProductWithNames[]>
  onRetry: () => void
}

function NotificationsMenu({ products, onRetry }: NotificationsMenuProps) {
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  // After following a link the focus belongs to the new page, not to the bell.
  const isLeaving = useRef(false)

  const notifications =
    products.status === 'ready' ? getNotifications(products.data) : []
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

        {products.status === 'loading' && (
          <LoadingStatus label="Cargando notificaciones…" className="gap-2 px-1">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </LoadingStatus>
        )}

        {products.status === 'error' && (
          <LoadError message="No se pudieron cargar las notificaciones." onRetry={onRetry} />
        )}

        {products.status === 'ready' && count === 0 && (
          <p className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
            <BellOff aria-hidden="true" className="size-6" />
            No tienes notificaciones.
          </p>
        )}

        {count > 0 && (
          <ul className="flex animate-in flex-col gap-1 duration-200 fade-in-0">
            {notifications.map((notification) => {
              const { Icon, className } = icons[notification.kind]
              const to = paths.product(notification.product.id)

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
                      <span className="font-semibold break-words">
                        {notification.product.name}
                      </span>
                      {notification.kind === 'out-of-stock' && (
                        <span className="text-sm text-muted-foreground">Sin stock</span>
                      )}
                      {notification.kind === 'low-stock' && (
                        <span className="text-sm text-muted-foreground tabular-nums">
                          Stock bajo: quedan {notification.product.stock_quantity}
                        </span>
                      )}
                      {(notification.kind === 'expired' || notification.kind === 'soon') && (
                        <ExpiryInfo date={notification.date} />
                      )}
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
