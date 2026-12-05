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
import { AddressMenu, PhoneMenu } from './ContactMenu.tsx'
import {
  ACTIONS,
  ACTIONS_CELL,
  ACTIONS_HEAD,
  CARD_ONLY,
  CELL,
  HEAD,
  HEADER_ROW_GROUP,
  ROW,
  TABLE_ONLY,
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

/** An empty cell: a dash on screen, its meaning for screen readers. */
function Missing({ label }: { label: string }) {
  return (
    <>
      <span aria-hidden="true" className="text-sm text-muted-foreground">
        —
      </span>
      <span className="sr-only">{label}</span>
    </>
  )
}

/** Same layout as `ProductTable`, inside the list's card. */
function CustomerTable({ customers, balances, renderActions }: CustomerTableProps) {
  return (
    <div className="@container">
      <Table className="block @4xl:table">
        <TableHeader className={HEADER_ROW_GROUP}>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD}>Cliente</TableHead>
            <TableHead className={HEAD}>Teléfono</TableHead>
            <TableHead className={HEAD}>Dirección</TableHead>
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
                {/* Narrow rows have no columns: phone and address go under the name. */}
                {customer.phone && (
                  <span className={`block ${CARD_ONLY}`}>
                    <PhoneMenu value={customer.phone} ownerName={customer.name} />
                  </span>
                )}
                {customer.address && (
                  <span className={`block ${CARD_ONLY}`}>
                    <AddressMenu value={customer.address} ownerName={customer.name} />
                  </span>
                )}
                {(balances?.get(customer.id) ?? 0) > 0 && (
                  <Badge variant="warning" className="mt-1.5 text-sm tabular-nums">
                    Debe {formatCLP(balances?.get(customer.id) ?? 0)}
                  </Badge>
                )}
              </th>

              <TableCell className={`${CELL} ${TABLE_ONLY} whitespace-nowrap`}>
                {customer.phone ? (
                  <PhoneMenu value={customer.phone} ownerName={customer.name} />
                ) : (
                  <Missing label="Sin teléfono" />
                )}
              </TableCell>

              <TableCell className={`${CELL} ${TABLE_ONLY} wrap-anywhere`}>
                {customer.address ? (
                  <AddressMenu value={customer.address} ownerName={customer.name} />
                ) : (
                  <Missing label="Sin dirección" />
                )}
              </TableCell>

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
