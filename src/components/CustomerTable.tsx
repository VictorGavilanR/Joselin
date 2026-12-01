import type { CSSProperties, ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Customer } from '../types/customer.ts'

// Same layout as `ProductTable`: a card in a narrow container and a table row
// in a wide one, entering one after the other.
const ROW =
  'stagger grid animate-in grid-cols-1 items-center gap-y-1.5 rounded-xl border bg-card px-4 pt-5 pb-3 shadow-xs transition-[box-shadow,background-color] duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:bg-card hover:shadow-md @4xl:table-row @4xl:rounded-none @4xl:border-0 @4xl:border-b @4xl:shadow-none @4xl:slide-in-from-bottom-0 @4xl:last:border-b-0 @4xl:even:bg-muted/30 @4xl:hover:bg-muted/70 @4xl:hover:shadow-none'
// Horizontal padding shared by headers and cells: a little tighter just above
// the breakpoint, so every column fits without scrolling.
const PAD_X = '@4xl:px-3 @min-[58rem]:px-4'
const CELL = `block min-w-0 p-0 @4xl:table-cell @4xl:py-4 ${PAD_X}`
const HEAD = `h-14 ${PAD_X} text-inherit`
// Shown only in cards, where there are no column headers.
const CARD_ONLY = '@4xl:hidden'
// Shown only in the table.
const TABLE_ONLY = 'hidden @4xl:table-cell'

/** Marks an empty column; cards just leave the value out. */
function Dash() {
  return (
    <span aria-hidden="true" className="hidden text-muted-foreground @4xl:inline">
      —
    </span>
  )
}

interface CustomerTableProps {
  customers: Customer[]
  /** Actions of one customer, usually `RowAction`s. */
  renderActions: (customer: Customer) => ReactNode
}

function CustomerTable({ customers, renderActions }: CustomerTableProps) {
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
              <TableHead className={`${HEAD} w-[30%]`}>Clienta</TableHead>
              <TableHead className={`${HEAD} w-[18%]`}>Teléfono</TableHead>
              <TableHead className={HEAD}>Dirección</TableHead>
              <TableHead className={`${HEAD} w-px text-right @4xl:pr-5 @min-[58rem]:pr-5`}>Acciones</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="flex flex-col gap-3 @4xl:table-row-group">
            {customers.map((customer, index) => {
              const number = index + 1

              return (
                <TableRow
                  key={customer.id}
                  style={{ '--stagger': index } as CSSProperties}
                  className={ROW}
                >
                  <TableCell
                    className={`${CELL} ${TABLE_ONLY} text-right text-muted-foreground tabular-nums @4xl:pr-0 @min-[58rem]:pr-0`}
                  >
                    {number}
                  </TableCell>

                  <th scope="row" className={`${CELL} text-left font-semibold wrap-anywhere`}>
                    <span className="block @4xl:min-w-36">
                      <span
                        className={`mr-1.5 font-normal text-muted-foreground tabular-nums ${CARD_ONLY}`}
                      >
                        {number}.
                      </span>
                      {customer.name}
                    </span>
                  </th>

                  <TableCell
                    className={`${CELL} text-sm break-words text-muted-foreground tabular-nums @4xl:whitespace-nowrap ${customer.phone ? '' : 'hidden'}`}
                  >
                    {customer.phone ? (
                      <>
                        <span className={CARD_ONLY}>Teléfono: </span>
                        {customer.phone}
                      </>
                    ) : (
                      <Dash />
                    )}
                  </TableCell>

                  <TableCell
                    className={`${CELL} text-sm break-words whitespace-normal text-muted-foreground ${customer.address ? '' : 'hidden'}`}
                  >
                    {customer.address ? (
                      <>
                        <span className={CARD_ONLY}>Dirección: </span>
                        {customer.address}
                      </>
                    ) : (
                      <Dash />
                    )}
                  </TableCell>

                  <TableCell
                    className={`${CELL} mt-3 border-t pt-3 @4xl:mt-0 @4xl:w-px @4xl:border-t-0 @4xl:py-2 @4xl:pr-2 @min-[58rem]:pr-2`}
                  >
                    <div className="-mx-2 flex flex-wrap justify-end gap-0.5 @4xl:mx-0 @4xl:flex-nowrap @4xl:gap-1 @min-[58rem]:gap-1.5">
                      {renderActions(customer)}
                    </div>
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

export default CustomerTable
