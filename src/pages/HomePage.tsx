import { useState } from 'react'
import { Link } from 'react-router'
import { primaryLinkClass } from '../components/classNames.ts'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { formatLongDate, greeting } from '../lib/date.ts'
import { getNotifications, type Notification } from '../lib/notifications.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'

function summarize(products: ProductWithNames[]) {
  const notifications = getNotifications(products)
  const count = (kind: Notification['kind']) =>
    notifications.filter((notification) => notification.kind === kind).length

  return [
    { label: 'Productos activos', value: products.length },
    { label: 'Sin stock', value: count('out-of-stock') },
    { label: 'Por vencer', value: count('soon') },
    { label: 'Vencidos', value: count('expired') },
  ]
}

function HomePage() {
  const { products } = useLayoutData()
  const { state, retry } = products
  // Read once on opening the page.
  const [now] = useState(() => new Date())

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold text-primary">{greeting(now)}, Joselin</h1>
        <p className="first-letter:uppercase">{formatLongDate(now)}</p>
      </div>

      <OfflineNotice />

      <section aria-labelledby="summary-title" className="flex flex-col gap-3">
        <h2 id="summary-title" className="text-xl font-semibold text-primary">
          Resumen de productos
        </h2>

        {state.status === 'loading' && <p role="status">Cargando resumen…</p>}

        {state.status === 'error' && (
          <LoadError message="No se pudo cargar el resumen." onRetry={retry} />
        )}

        {state.status === 'ready' && state.data.length === 0 && (
          <>
            <p>Todavía no hay productos. Agrega el primero.</p>
            <Link to={paths.newProduct} className={primaryLinkClass}>
              Añadir producto
            </Link>
          </>
        )}

        {state.status === 'ready' && state.data.length > 0 && (
          <dl className="grid grid-cols-2 gap-2">
            {summarize(state.data).map(({ label, value }) => (
              <div
                key={label}
                className="flex flex-col rounded-lg border border-secondary bg-white p-3"
              >
                <dt className="text-sm">{label}</dt>
                <dd className="text-3xl font-semibold text-primary">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </>
  )
}

export default HomePage
