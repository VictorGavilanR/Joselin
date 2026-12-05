import { HandCoins, Receipt } from 'lucide-react'
import { useCallback, useMemo, useState, type CSSProperties } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useLoad } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { useShowMore } from '../hooks/useShowMore.ts'
import { formatCLP } from '../lib/currency.ts'
import { customerBalance, nextDueDate, remainingBySale } from '../lib/customerAccount.ts'
import { formatDate, formatDay, todayISO } from '../lib/date.ts'
import {
  getCustomerAccount,
  type AccountHistorySale,
} from '../services/payments.ts'
import type { Payment } from '../types/sale.ts'
import { ShowMoreButton } from './ListPaging.tsx'
import LoadError from './LoadError.tsx'
import PaymentDialog from './PaymentDialog.tsx'
import { LoadingStatus } from './Spinner.tsx'

const METHOD_LABELS: Record<Payment['method'], string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
}

type HistoryEntry =
  | { type: 'sale'; at: string; sale: AccountHistorySale }
  | { type: 'payment'; at: string; payment: Payment }

const productCount = (sale: AccountHistorySale) => {
  const units = sale.items.reduce((sum, item) => sum + item.quantity, 0)
  return units === 1 ? '1 producto' : `${units} productos`
}

function paymentLabel(payment: Payment) {
  if (payment.kind === 'refund') return 'Devolución'
  return payment.sale_id ? 'Pago al vender' : 'Abono'
}

function SaleEntry({ sale, remaining }: { sale: AccountHistorySale; remaining: number }) {
  return (
    <>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-semibold">Venta</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {formatDay(sale.sold_at)} · {productCount(sale)}
        </span>
      </div>
      <div className="flex flex-col items-end gap-1 text-right">
        <span className="font-semibold tabular-nums">{formatCLP(sale.total)}</span>
        {sale.voided_at ? (
          <Badge variant="outline" className="text-sm">
            Anulada
          </Badge>
        ) : remaining > 0 ? (
          <Badge variant="warning" className="text-sm tabular-nums">
            Falta {formatCLP(remaining)}
          </Badge>
        ) : (
          <Badge variant="secondary" className="text-sm">
            Pagada
          </Badge>
        )}
      </div>
    </>
  )
}

function PaymentEntry({ payment }: { payment: Payment }) {
  return (
    <>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-semibold">{paymentLabel(payment)}</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {formatDay(payment.paid_at)} · {METHOD_LABELS[payment.method]}
        </span>
        {payment.note && (
          <span className="text-sm break-words text-muted-foreground">{payment.note}</span>
        )}
      </div>
      <div className="flex flex-col items-end gap-1 text-right">
        <span className="font-semibold tabular-nums">
          {payment.kind === 'refund' ? '+' : '−'}
          {formatCLP(payment.amount)}
        </span>
        {payment.voided_at && (
          <Badge variant="outline" className="text-sm">
            Anulado
          </Badge>
        )}
      </div>
    </>
  )
}

interface CustomerAccountProps {
  customerId: string
  /** The page's own form is being saved. */
  disabled: boolean
  /** Reports the write synchronously, before and after it. */
  onSavingChange: (isSaving: boolean) => void
  /** Something typed in "Registrar abono" is not saved. */
  onDirtyChange: (isDirty: boolean) => void
  /** The customer no longer exists. */
  onCustomerGone: () => void
}

/**
 * What the customer owes, her next collection date, "Registrar abono" and her
 * sales and payments. Saved apart from the customer's form.
 */
function CustomerAccount({
  customerId,
  disabled,
  onSavingChange,
  onDirtyChange,
  onCustomerGone,
}: CustomerAccountProps) {
  const load = useCallback(() => getCustomerAccount(customerId), [customerId])
  const { state, retry, refresh } = useLoad(load)
  const isOnline = useOnlineStatus()
  const [isPaying, setIsPaying] = useState(false)
  const { limit, showMore, listRef } = useShowMore(customerId)

  const account = useMemo(() => {
    if (state.status !== 'ready') return null
    const { sales, payments } = state.data
    const remaining = remainingBySale(sales, payments)
    const history: HistoryEntry[] = [
      ...sales.map((sale) => ({ type: 'sale' as const, at: sale.sold_at, sale })),
      ...payments.map((payment) => ({ type: 'payment' as const, at: payment.paid_at, payment })),
    ]
    // Newest first, by the moment itself (the texts may differ in format).
    history.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

    return {
      balance: customerBalance(sales, payments),
      nextDue: nextDueDate(
        sales.filter((sale) => !sale.voided_at),
        remaining,
      ),
      remaining,
      history,
    }
  }, [state])

  const balance = account?.balance ?? 0
  const isOverdue = account?.nextDue != null && account.nextDue < todayISO()

  return (
    <section aria-labelledby="account-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="account-title" className="font-heading text-xl font-semibold">
          Cuenta
        </h2>
        <p className="text-sm text-muted-foreground">
          Los abonos se guardan con su propio botón.
        </p>
      </div>

      <Card className="@container">
        <CardContent className="gap-5">
          {state.status === 'loading' && (
            <LoadingStatus label="Cargando cuenta…">
              <Skeleton className="h-20 rounded-lg" />
              <Skeleton className="h-32 rounded-lg" />
            </LoadingStatus>
          )}

          {state.status === 'error' && (
            <LoadError message="No se pudo cargar la cuenta del cliente." onRetry={retry} />
          )}

          {account && (
            <>
              <div className="flex flex-col gap-4 @md:flex-row @md:items-end @md:justify-between">
                <dl className="flex flex-col gap-3 @sm:flex-row @sm:gap-8">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-sm text-muted-foreground">
                      {balance < 0 ? 'Saldo a favor' : 'Debe'}
                    </dt>
                    <dd className="text-2xl font-semibold tabular-nums">
                      {balance === 0 ? 'Al día' : formatCLP(Math.abs(balance))}
                    </dd>
                  </div>
                  {account.nextDue && balance > 0 && (
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-sm text-muted-foreground">Próximo cobro</dt>
                      <dd className="flex flex-wrap items-center gap-2 text-lg font-semibold tabular-nums">
                        {formatDate(account.nextDue)}
                        {isOverdue && (
                          <Badge variant="destructive" className="text-sm">
                            Atrasado
                          </Badge>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>

                <Button
                  size="lg"
                  disabled={disabled || balance <= 0 || !isOnline}
                  onClick={() => setIsPaying(true)}
                  className="@md:self-auto"
                >
                  <HandCoins aria-hidden="true" />
                  Registrar abono
                </Button>
              </div>

              {!isOnline && balance > 0 && (
                <p className="-mt-2 text-sm text-muted-foreground">
                  Sin conexión. Conéctate para registrar un abono.
                </p>
              )}

              <div className="flex flex-col gap-3">
                <h3 className="text-lg font-semibold">Movimientos</h3>

                {account.history.length === 0 ? (
                  <p className="flex items-center gap-3 rounded-lg border border-dashed border-secondary p-4 text-muted-foreground">
                    <Receipt aria-hidden="true" className="size-5 shrink-0" />
                    Todavía no tiene ventas ni abonos.
                  </p>
                ) : (
                  <div ref={listRef} className="overflow-hidden rounded-lg border">
                    <ul className="flex flex-col divide-y">
                      {account.history.slice(0, limit).map((entry, index) => (
                        <li
                          key={entry.type === 'sale' ? `s-${entry.sale.id}` : `p-${entry.payment.id}`}
                          data-row={index}
                          tabIndex={-1}
                          style={{ '--stagger': Math.min(index % 50, 6) } as CSSProperties}
                          className={cn(
                            'stagger flex animate-in items-start justify-between gap-4 p-4 duration-300 ease-out fill-mode-both fade-in-0 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                            (entry.type === 'sale' ? entry.sale.voided_at : entry.payment.voided_at) &&
                              'opacity-70',
                          )}
                        >
                          {entry.type === 'sale' ? (
                            <SaleEntry
                              sale={entry.sale}
                              remaining={account.remaining.get(entry.sale.id) ?? 0}
                            />
                          ) : (
                            <PaymentEntry payment={entry.payment} />
                          )}
                        </li>
                      ))}
                    </ul>
                    <ShowMoreButton
                      remaining={account.history.length - Math.min(limit, account.history.length)}
                      onClick={showMore}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {account && (
        <PaymentDialog
          open={isPaying}
          onClose={() => setIsPaying(false)}
          customerId={customerId}
          balance={Math.max(balance, 0)}
          onSavingChange={onSavingChange}
          onDirtyChange={onDirtyChange}
          onAccountChanged={refresh}
          onCustomerGone={onCustomerGone}
        />
      )}
    </section>
  )
}

export default CustomerAccount
