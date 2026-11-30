import {
  ArrowRight,
  CalendarClock,
  CalendarX,
  PackagePlus,
  PackageX,
  Plus,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import Avatar from '../components/Avatar.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { formatLongDate, greeting } from '../lib/date.ts'
import { getNotifications, type Notification } from '../lib/notifications.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'

/** Counts that need attention, each with its look while above zero. */
function alerts(products: ProductWithNames[]) {
  const notifications = getNotifications(products)
  const count = (kind: Notification['kind']) =>
    notifications.filter((notification) => notification.kind === kind).length

  return [
    {
      label: 'Sin stock',
      value: count('out-of-stock'),
      Icon: PackageX,
      tone: 'bg-muted text-primary',
    },
    {
      label: 'Por vencer',
      value: count('soon'),
      Icon: CalendarClock,
      tone: 'bg-warning/20 text-foreground',
    },
    {
      label: 'Vencidos',
      value: count('expired'),
      Icon: CalendarX,
      tone: 'bg-destructive/10 text-destructive',
    },
  ]
}

function Summary({ products }: { products: ProductWithNames[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <div className="relative grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1 rounded-2xl bg-primary p-6 text-primary-foreground shadow-sm transition-colors hover:bg-primary/95 sm:col-span-3">
        <dt className="col-span-2 font-medium">Productos activos</dt>
        <dd className="text-5xl font-semibold tabular-nums">{products.length}</dd>
        <dd>
          {/* The stretched link makes the whole card clickable. */}
          <Link
            to={paths.products}
            className="flex min-h-11 items-center gap-2 font-semibold after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            Ver productos
            <ArrowRight aria-hidden="true" className="size-5" />
          </Link>
        </dd>
      </div>

      {alerts(products).map(({ label, value, Icon, tone }) => (
        <div
          key={label}
          className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl border bg-card p-4 shadow-xs sm:grid-cols-1"
        >
          <dt className="flex items-center gap-3 font-medium">
            <span
              aria-hidden="true"
              className={cn(
                'flex size-11 items-center justify-center rounded-full',
                value > 0 ? tone : 'bg-muted text-muted-foreground',
              )}
            >
              <Icon className="size-5" />
            </span>
            {label}
          </dt>
          <dd className="text-3xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function HomePage() {
  const { products, avatarUrl } = useLayoutData()
  const { state, retry } = products
  // Read once on opening the page.
  const [now] = useState(() => new Date())

  return (
    <>
      <PageHeader
        title={`${greeting(now)}, Joselin`}
        // Decorative: the name is in the heading.
        media={<Avatar url={avatarUrl} className="size-15 shadow-md ring-4 ring-card sm:size-18" />}
        detail={formatLongDate(now)}
      />

      <OfflineNotice />

      <section aria-labelledby="summary-title" className="mt-2 flex flex-col gap-3">
        <h2 id="summary-title" className="font-heading text-xl font-semibold">
          Resumen de productos
        </h2>

        {state.status === 'loading' && (
          <div role="status" className="grid gap-3 sm:grid-cols-3">
            <span className="sr-only">Cargando resumen…</span>
            <Skeleton className="h-34 rounded-2xl sm:col-span-3" />
            <Skeleton className="h-20 rounded-xl sm:h-28" />
            <Skeleton className="h-20 rounded-xl sm:h-28" />
            <Skeleton className="h-20 rounded-xl sm:h-28" />
          </div>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudo cargar el resumen." onRetry={retry} />
        )}

        {state.status === 'ready' && state.data.length === 0 && (
          <Empty className="flex-none border border-secondary bg-card px-6 py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="size-14 rounded-full text-primary">
                <PackagePlus aria-hidden="true" />
              </EmptyMedia>
              <p className="text-base font-medium">Todavía no hay productos. Agrega el primero.</p>
            </EmptyHeader>
            <EmptyContent>
              <Link to={paths.newProduct} className={buttonVariants({ size: 'lg' })}>
                <Plus aria-hidden="true" />
                Añadir producto
              </Link>
            </EmptyContent>
          </Empty>
        )}

        {state.status === 'ready' && state.data.length > 0 && <Summary products={state.data} />}
      </section>
    </>
  )
}

export default HomePage
