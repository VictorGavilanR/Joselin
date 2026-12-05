import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CalendarX,
  PackageMinus,
  PackagePlus,
  PackageX,
  Plus,
  Wallet,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import Avatar from '../components/Avatar.tsx'
import CountUp from '../components/CountUp.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { formatLongDate, greeting } from '../lib/date.ts'
import { getNotifications, type ProductNotification } from '../lib/notifications.ts'
import { meetingsLeftToday, paymentStatus, splitPayments } from '../lib/reminderStatus.ts'
import { paths } from '../lib/routes.ts'
import type { ProductWithNames } from '../types/product.ts'
import type { Meeting, PaymentReminder } from '../types/reminder.ts'

/** Counts that need attention, each with its look while above zero. */
function alerts(products: ProductWithNames[]) {
  const notifications = getNotifications(products)
  const count = (kind: ProductNotification['kind']) =>
    notifications.filter((notification) => notification.kind === kind).length

  return [
    {
      label: 'Sin stock',
      value: count('out-of-stock'),
      Icon: PackageX,
      tone: 'bg-accent text-accent-foreground',
    },
    {
      label: 'Stock bajo',
      value: count('low-stock'),
      Icon: PackageMinus,
      tone: 'bg-warning/20 text-foreground',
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
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* The whole card is a link: it lifts on hover and gives way on press. */}
      <div className="relative grid animate-in grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1 sheen shine rounded-2xl bg-primary p-6 text-primary-foreground shadow-sm transition-[background-color,box-shadow,translate,scale] duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:-translate-y-0.5 hover:bg-primary/95 hover:shadow-lg active:translate-y-0 active:scale-[0.99] sm:col-span-2 lg:col-span-4">
        <dt className="col-span-2 font-medium">Productos activos</dt>
        <dd className="text-5xl font-semibold tabular-nums">
          <CountUp value={products.length} />
        </dd>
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

      {alerts(products).map(({ label, value, Icon, tone }, index) => (
        <div
          key={label}
          // Each card enters a little after the previous one (and the main card).
          style={{ '--stagger': index + 1 } as CSSProperties}
          className="stagger grid animate-in grid-cols-[1fr_auto] items-center gap-3 rounded-xl border bg-card sheen-border p-4 shadow-xs transition-shadow duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:shadow-md lg:grid-cols-1"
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
          <dd className="text-3xl font-semibold tabular-nums">
            <CountUp value={value} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Today's meetings and the pending payments that need attention. */
function reminderCards(meetings: Meeting[], payments: PaymentReminder[], now: Date) {
  const pending = splitPayments(payments).pending
  const countPayments = (status: 'overdue' | 'soon') =>
    pending.filter((payment) => paymentStatus(payment, now) === status).length

  return [
    {
      label: 'Reuniones hoy',
      value: meetingsLeftToday(meetings, now).length,
      Icon: CalendarDays,
      tone: 'bg-accent text-accent-foreground',
      to: paths.meetings,
    },
    {
      label: 'Pagos atrasados',
      value: countPayments('overdue'),
      Icon: Wallet,
      tone: 'bg-destructive/10 text-destructive',
      to: paths.payments,
    },
    {
      label: 'Pagos que vencen pronto',
      value: countPayments('soon'),
      Icon: Wallet,
      tone: 'bg-warning/20 text-foreground',
      to: paths.payments,
    },
  ]
}

/** Counts of reminders; each card opens its list. */
function Reminders({ now }: { now: Date }) {
  const { meetings, payments } = useLayoutData()
  const failed = [meetings, payments].filter(({ state }) => state.status === 'error')

  if (failed.length > 0) {
    return (
      <LoadError
        message="No se pudieron cargar los recordatorios."
        onRetry={() => failed.forEach((source) => source.retry())}
      />
    )
  }

  if (meetings.state.status !== 'ready' || payments.state.status !== 'ready') {
    return (
      <LoadingStatus label="Cargando recordatorios…">
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((card) => (
            <Skeleton key={card} className="h-20 rounded-xl" />
          ))}
        </div>
      </LoadingStatus>
    )
  }

  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {reminderCards(meetings.state.data, payments.state.data, now).map(
        ({ label, value, Icon, tone, to }, index) => (
          <div
            key={label}
            style={{ '--stagger': index } as CSSProperties}
            className="stagger relative grid animate-in grid-cols-[1fr_auto] items-center gap-3 rounded-xl border bg-card sheen-border p-4 shadow-xs transition-shadow duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:shadow-md"
          >
            <dt className="flex items-center gap-3 font-medium">
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-full',
                  value > 0 ? tone : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-5" />
              </span>
              {/* The stretched link makes the whole card clickable. */}
              <Link
                to={to}
                className="flex min-h-11 items-center after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
              >
                {label}
              </Link>
            </dt>
            <dd className="text-3xl font-semibold tabular-nums">
              <CountUp value={value} />
            </dd>
          </div>
        ),
      )}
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
          <LoadingStatus label="Cargando resumen…">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-34 rounded-2xl sm:col-span-2 lg:col-span-4" />
              {[0, 1, 2, 3].map((card) => (
                <Skeleton key={card} className="h-20 rounded-xl lg:h-28" />
              ))}
            </div>
          </LoadingStatus>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudo cargar el resumen." onRetry={retry} />
        )}

        {state.status === 'ready' && state.data.length === 0 && (
          <Empty className="flex-none animate-in border border-secondary bg-card px-6 py-12 duration-300 ease-out fade-in-0">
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

      <section aria-labelledby="reminders-title" className="flex flex-col gap-3">
        <h2 id="reminders-title" className="font-heading text-xl font-semibold">
          Recordatorios
        </h2>
        <Reminders now={now} />
      </section>
    </>
  )
}

export default HomePage
