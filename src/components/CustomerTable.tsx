import type { CSSProperties, ReactNode } from 'react'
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
import type { CustomerBalances } from '../lib/customerFilters.ts'
import type { Customer } from '../types/customer.ts'
import {
  ACTIONS,
  ACTIONS_CELL,
  ACTIONS_HEAD,
  CELL,
  HEAD,
  HEADER_ROW_GROUP,
  ROW,
} from './inCardTable.ts'

// Narrow rows: the customer on top, then the actions.
const CUSTOMER_ROW = `${ROW} grid-cols-1`

interface CustomerTableProps {
  customers: Customer[]
  /** What each one owes; shows "Debe $X" when above 0. */
  balances?: CustomerBalances
  /** Actions of one customer: the main one visible, the rest in a menu. */
  renderActions: (customer: Customer) => ReactNode
}

/** Same layout as `ProductTable`, inside the list's card. */
function CustomerTable({ customers, balances, renderActions }: CustomerTableProps) {
  return (
    <div className="@container">
      <Table className="block @4xl:table">
        <TableHeader className={HEADER_ROW_GROUP}>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD}>Cliente</TableHead>
            <TableHead className={ACTIONS_HEAD}>Acciones</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody className="block @4xl:table-row-group">
          {customers.map((customer, index) => (
            <TableRow
              key={customer.id}
              data-row={index}
              // Reachable from code, so "Mostrar más" can move the focus here.
              tabIndex={-1}
              style={{ '--stagger': index } as CSSProperties}
              className={CUSTOMER_ROW}
            >
              <th scope="row" className={`${CELL} text-left font-normal wrap-anywhere`}>
                <span className="block font-semibold">{customer.name}</span>
                {customer.phone && (
                  <span className="mt-0.5 block text-sm text-muted-foreground tabular-nums">
                    {customer.phone}
                  </span>
                )}
                {customer.address && (
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {customer.address}
                  </span>
                )}
                {(balances?.get(customer.id) ?? 0) > 0 && (
                  <Badge variant="warning" className="mt-1.5 text-sm tabular-nums">
                    Debe {formatCLP(balances?.get(customer.id) ?? 0)}
                  </Badge>
                )}
              </th>

              <TableCell className={ACTIONS_CELL}>
                <div className={ACTIONS}>{renderActions(customer)}</div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default CustomerTable
