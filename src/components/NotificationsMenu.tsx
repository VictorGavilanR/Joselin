import { Link } from 'react-router'
import type { LoadState } from '../hooks/useLoad.ts'
import { getNotifications } from '../lib/notifications.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import Dropdown from './Dropdown.tsx'
import ExpiryInfo from './ExpiryInfo.tsx'
import { BellIcon } from './icons.tsx'
import LoadError from './LoadError.tsx'

interface NotificationsMenuProps {
  products: LoadState<ProductWithNames[]>
  onRetry: () => void
}

function NotificationsMenu({ products, onRetry }: NotificationsMenuProps) {
  const notifications =
    products.status === 'ready' ? getNotifications(products.data) : []
  const count = notifications.length

  return (
    <Dropdown
      label={count > 0 ? `Notificaciones (${count})` : 'Notificaciones'}
      title="Notificaciones"
      icon={
        <>
          <BellIcon />
          {count > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-0 right-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs leading-5 font-semibold text-white"
            >
              {count > 99 ? '99+' : count}
            </span>
          )}
        </>
      }
    >
      {(close) => (
        <>
          <h2 className="font-semibold text-primary">Notificaciones</h2>

          {products.status === 'loading' && <p role="status">Cargando…</p>}

          {products.status === 'error' && (
            <LoadError
              message="No se pudieron cargar las notificaciones."
              onRetry={onRetry}
            />
          )}

          {products.status === 'ready' && count === 0 && (
            <p>No tienes notificaciones.</p>
          )}

          {count > 0 && (
            <ul className="flex flex-col gap-2">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <Link
                    to={paths.product(notification.product.id)}
                    onClick={close}
                    className="flex w-full flex-col gap-1 rounded-lg border border-secondary p-2 text-left"
                  >
                    <span className="font-semibold break-words">
                      {notification.product.name}
                    </span>
                    {notification.kind === 'out-of-stock' ? (
                      <span className="text-sm">Sin stock</span>
                    ) : (
                      <ExpiryInfo date={notification.date} />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Dropdown>
  )
}

export default NotificationsMenu
