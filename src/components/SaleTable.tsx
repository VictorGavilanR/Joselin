import type { CSSProperties } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCLP } from '../lib/currency.ts'
import { formatDateTime, formatShortDate } from '../lib/date.ts'
import type { SaleWithDetails } from '../types/sale.ts'

// Same layout as `ProductTable`: a card in a narrow container and a table row
// in a wide one, entering one after the other.
const ROW =
  'stagger grid animate-in grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-xl border bg-card px-4 pt-5 pb-4 shadow-xs transition-[box-shadow,background-color] duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:bg-card hover:shadow-md @4xl:table-row @4xl:rounded-none @4xl:border-0 @4xl:border-b @4xl:shadow-none @4xl:slide-in-from-bottom-0 @4xl:last:border-b-0 @4xl:even:bg-muted/30 @4xl:hover:bg-muted/70 @4xl:hover:shadow-none'
const PAD_X = '@4xl:px-3 @min-[58rem]:px-4'
const CELL = `block min-w-0 p-0 @4xl:table-cell @4xl:py-4 ${PAD_X}`
const HEAD = `h-14 ${PAD_X} text-inherit`
// Shown only in cards, where there are no column headers.
const CARD_ONLY = '@4xl:hidden'
// Shown only in the table.
const TABLE_ONLY = 'hidden @4xl:table-cell'
// Rows enter one after the other, up to this many steps.
const MAX_STAGGER = 6

/** "2 × Labial, 1 × Perfume (por pedido)". */
function itemsSummary(sale: SaleWithDetails) {
  return sale.items
    .map(
      (item) =>
        `${item.quantity} × ${item.product.name}${item.kind === 'on_order' ? ' (por pedido)' : ''}`,
    )
    .join(', ')
}

/**
 * Paid when the customer's payments cover it (`remainingBySale`: its own
 * payment first, then her abonos oldest sale first); otherwise pending, with
 * what is left and the approximate date to collect it when there is one. A
 * sale without a customer was always paid at once.
 */
function PaymentBadge({ sale, remaining }: { sale: SaleWithDetails; remaining: number }) {
  if (sale.paid_at_once || remaining <= 0) {
    return (
      <Badge variant="secondary" className="text-sm">
        Pagada
      </Badge>
    )
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 @4xl:flex-col @4xl:gap-1">
      <Badge variant="warning" className="text-sm tabular-nums">
        Pendiente · Falta {formatCLP(remaining)}
      </Badge>
      {sale.due_date && (
        <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
          Cobrar: {formatShortDate(sale.due_date)}
        </span>
      )}
    </span>
  )
}

interface SaleTableProps {
  sales: SaleWithDetails[]
  /** What each sale still owes, by id (`remainingBySale`). */
  remaining: Map<string, number>
}

function SaleTable({ sales, remaining }: SaleTableProps) {
  return (
    <div className="@container">
      <div className="@4xl:overflow-hidden @4xl:rounded-xl @4xl:border @4xl:bg-card @4xl:shadow-xs">
        <Table className="block @4xl:table">
          <TableHeader className="hidden bg-muted text-muted-foreground @4xl:table-header-group">
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${HEAD} w-12 text-right @4xl:pr-0 @min-[58rem]:pr-0`}>
                <span aria-hidden="true">#</span>
                <span className="sr-only">Número</span>
              </TableHead>
              <TableHead className={`${HEAD} w-[15%]`}>Fecha</TableHead>
              <TableHead className={`${HEAD} w-[20%]`}>Cliente</TableHead>
              <TableHead className={HEAD}>Productos</TableHead>
              <TableHead className={`${HEAD} w-[11%] text-right`}>Total</TableHead>
              <TableHead className={`${HEAD} w-[17%] text-center @4xl:pr-5 @min-[58rem]:pr-5`}>
                Pago
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="flex flex-col gap-3 @4xl:table-row-group">
            {sales.map((sale, index) => {
              const number = index + 1

              return (
                <TableRow
                  key={sale.id}
                  style={{ '--stagger': Math.min(index, MAX_STAGGER) } as CSSProperties}
                  className={ROW}
                >
                  <TableCell
                    className={`${CELL} ${TABLE_ONLY} text-right text-muted-foreground tabular-nums @4xl:pr-0 @min-[58rem]:pr-0`}
                  >
                    {number}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-2 text-sm text-muted-foreground tabular-nums @4xl:text-base @4xl:whitespace-nowrap @4xl:text-foreground`}
                  >
                    {formatDateTime(sale.sold_at)}
                  </TableCell>

                  <th
                    scope="row"
                    className={`${CELL} col-start-1 row-start-1 text-left font-semibold wrap-anywhere`}
                  >
                    <span className="block @4xl:min-w-32">
                      <span
                        className={`mr-1.5 font-normal text-muted-foreground tabular-nums ${CARD_ONLY}`}
                      >
                        {number}.
                      </span>
                      {sale.customer?.name ?? (
                        <span className="font-normal text-muted-foreground">Sin cliente</span>
                      )}
                    </span>
                  </th>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-3 text-sm break-words whitespace-normal text-muted-foreground @4xl:text-foreground`}
                  >
                    <span className={CARD_ONLY}>Productos: </span>
                    {itemsSummary(sale)}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-start-2 row-start-1 self-start text-right text-lg font-semibold text-primary tabular-nums @4xl:text-base @4xl:whitespace-nowrap`}
                  >
                    {formatCLP(sale.total)}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-4 mt-2 @4xl:mt-0 @4xl:text-center @4xl:pr-5 @min-[58rem]:pr-5`}
                  >
                    <PaymentBadge
                      sale={sale}
                      // Not in the map only if voided; then nothing is owed.
                      remaining={remaining.get(sale.id) ?? 0}
                    />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export default SaleTable
