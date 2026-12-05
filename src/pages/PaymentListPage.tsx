import { CircleCheck, Pencil, Plus, Trash2, Undo2, Wallet } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import DeleteRecordDialog from '../components/DeleteRecordDialog.tsx'
import { PAYMENT_DELETION } from '../components/deletion.ts'
import EmptyList from '../components/EmptyList.tsx'
import { IN_CARD } from '../components/inCardTable.ts'
import { ShowMoreButton } from '../components/ListPaging.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import ReminderSection from '../components/ReminderSection.tsx'
import ReminderTable from '../components/ReminderTable.tsx'
import RowAction from '../components/RowAction.tsx'
import RowActionsMenu from '../components/RowActionsMenu.tsx'
import {
  OFFLINE_ERROR,
  PAYMENT_GONE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { useShowMore } from '../hooks/useShowMore.ts'
import { formatCLP } from '../lib/currency.ts'
import { formatWeekdayDate } from '../lib/date.ts'
import { BADGE_ENTER } from '../lib/motion.ts'
import {
  brandLabel,
  formatPaidDate,
  paymentName,
  paymentStatus,
  splitPayments,
} from '../lib/reminderStatus.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { setPaymentPaid } from '../services/reminders.ts'
import type { WriteResult } from '../services/saveResult.ts'
import type { PaymentReminder } from '../types/reminder.ts'

const pendingText = (count: number) =>
  count === 1 ? '1 pago pendiente' : `${count} pagos pendientes`

const STATUS_BADGES = {
  overdue: { text: 'Atrasado', variant: 'destructive' },
  soon: { text: 'Vence pronto', variant: 'warning' },
} as const

function PaymentSummary({ payment, now }: { payment: PaymentReminder; now: Date }) {
  const status = paymentStatus(payment, now)
  const badge = status === 'overdue' || status === 'soon' ? STATUS_BADGES[status] : null

  return (
    <>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{brandLabel(payment.brand)}</span>
        <span className="font-semibold tabular-nums">{formatCLP(payment.total)}</span>
      </span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
        <span>Fecha de pago: {formatWeekdayDate(payment.due_date, now)}</span>
        {badge && (
          <Badge variant={badge.variant} className={BADGE_ENTER}>
            {badge.text}
          </Badge>
        )}
      </span>
      {payment.paid_at && (
        <span className="mt-0.5 block text-sm text-muted-foreground tabular-nums">
          Pagado el {formatPaidDate(payment.paid_at)}
        </span>
      )}
      {payment.note && (
        <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
          {payment.note}
        </span>
      )}
    </>
  )
}

function PaymentListPage() {
  const { payments } = useLayoutData()
  const isOnline = useOnlineStatus()
  const navigate = useNavigate()
  // Read once on opening the page: it decides the "Atrasado" markers.
  const [now] = useState(() => new Date())
  // The payment stays set while the dialog closes.
  const [target, setTarget] = useState<PaymentReminder | null>(null)
  const [isAsking, setIsAsking] = useState(false)
  // Confirmed by the server, so shown without waiting for the reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const [paidChanges, setPaidChanges] = useState<Record<string, string | null>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const isRowGone = useRef(false)
  const paidList = useShowMore('paid')

  const { state } = payments
  const { pending, paid } =
    state.status === 'ready'
      ? splitPayments(
          state.data
            .filter((payment) => !removedIds.includes(payment.id))
            .map((payment) =>
              payment.id in paidChanges ? { ...payment, paid_at: paidChanges[payment.id] } : payment,
            ),
        )
      : { pending: [], paid: [] }
  const shownPaid = paid.slice(0, paidList.limit)

  async function setPaid(payment: PaymentReminder, isPaid: boolean) {
    if (isLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setSavingId(payment.id)

    let result: WriteResult
    try {
      result = await setPaymentPaid(payment.id, isPaid)
    } catch {
      result = 'unconfirmed'
    }

    const toastId = `unconfirmed-paid-${payment.id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success(isPaid ? 'Pago marcado como pagado' : 'Pago marcado como pendiente')
      setPaidChanges((changes) => ({
        ...changes,
        [payment.id]: isPaid ? new Date().toISOString() : null,
      }))
      // The row moves to the other section; keep the focus on the list.
      contentRef.current?.focus({ preventScroll: true })
    } else if (result === 'not-found') {
      toast.error(PAYMENT_GONE_ERROR)
    } else if (result === 'no-session') {
      toast.error(SESSION_ENDED_ERROR)
    } else if (result === 'rejected') {
      toast.error('No se pudo guardar el cambio. Inténtalo de nuevo.')
    } else {
      showUnconfirmedError(
        toastId,
        'No pudimos confirmar que se guardó. Revisa tu conexión y la lista de pagos antes de intentarlo de nuevo.',
      )
    }

    // Shows what the server has, here, on the home page and in the notifications.
    if (result !== 'no-session' && result !== 'rejected') payments.refresh()

    isLocked.current = false
    setSavingId(null)
  }

  function handleDeleted() {
    isRowGone.current = true
    setIsAsking(false)
    if (target) setRemovedIds((ids) => [...ids, target.id])
    payments.refresh()
  }

  // After deleting, the row and its button are gone; keep the focus on the list.
  function finalFocus() {
    if (!isRowGone.current) return true
    contentRef.current?.focus({ preventScroll: true })
    return false
  }

  function renderActions(payment: PaymentReminder) {
    const name = paymentName(payment)
    const isPaid = payment.paid_at !== null
    const isSaving = savingId === payment.id

    return (
      <>
        <RowAction
          label={
            isSaving ? 'Guardando…' : isPaid ? 'Marcar como pendiente' : 'Marcar como pagado'
          }
          ariaLabel={`${isPaid ? 'Marcar como pendiente' : 'Marcar como pagado'}: ${name}`}
          icon={isPaid ? Undo2 : CircleCheck}
          isBusy={isSaving}
          onClick={() => setPaid(payment, !isPaid)}
          // One at a time, and only with a connection.
          disabled={savingId !== null || !isOnline}
          alwaysShowLabel
          className="flex-1 @4xl:flex-none"
        />
        <RowActionsMenu
          itemName={name}
          isOffline={!isOnline}
          actions={[
            {
              label: 'Editar',
              icon: Pencil,
              onSelect: () => navigate(paths.payment(payment.id), { state: FROM_LIST }),
            },
            {
              label: 'Eliminar',
              icon: Trash2,
              isDestructive: true,
              disabled: !isOnline,
              onSelect: () => {
                isRowGone.current = false
                setTarget(payment)
                setIsAsking(true)
              },
            },
          ]}
        />
      </>
    )
  }

  const renderMain = (payment: PaymentReminder) => <PaymentSummary payment={payment} now={now} />

  return (
    <>
      <PageHeader
        title="Pagos"
        detail={
          state.status === 'ready'
            ? `${pendingText(pending.length)} a las marcas por tus pedidos`
            : 'Pagos a las marcas por tus pedidos'
        }
      >
        <Link to={paths.newPayment} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
          <Plus aria-hidden="true" />
          Nuevo pago
        </Link>
      </PageHeader>

      <OfflineNotice />

      <div ref={contentRef} tabIndex={-1} className="flex flex-col gap-5 focus:outline-none">
        {state.status === 'loading' && (
          <LoadingStatus label="Cargando pagos…">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-20 rounded-xl" />
            ))}
          </LoadingStatus>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudieron cargar los pagos." onRetry={payments.retry} />
        )}

        {state.status === 'ready' && (
          <ReminderSection title="Pendientes" count={pending.length}>
            {pending.length === 0 ? (
              <EmptyList icon={Wallet} className={IN_CARD}>
                {paid.length === 0
                  ? 'Todavía no hay pagos. Agrega el primero.'
                  : 'No tienes pagos pendientes.'}
              </EmptyList>
            ) : (
              <ReminderTable
                heading="Pago"
                items={pending}
                renderMain={renderMain}
                renderActions={renderActions}
              />
            )}
          </ReminderSection>
        )}

        {paid.length > 0 && (
          <ReminderSection title="Pagados" count={paid.length}>
            <div ref={paidList.listRef}>
              <ReminderTable
                heading="Pago"
                items={shownPaid}
                renderMain={renderMain}
                renderActions={renderActions}
              />
              <ShowMoreButton
                remaining={paid.length - shownPaid.length}
                onClick={paidList.showMore}
              />
            </div>
          </ReminderSection>
        )}
      </div>

      <DeleteRecordDialog
        subject={PAYMENT_DELETION}
        item={target && { id: target.id, name: paymentName(target) }}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onDeleted={handleDeleted}
        // Shows what the server has.
        onUnconfirmed={payments.refresh}
        onNotFound={payments.refresh}
        finalFocus={finalFocus}
      />
    </>
  )
}

export default PaymentListPage
