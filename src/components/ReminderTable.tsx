import type { CSSProperties, ReactNode } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ACTIONS,
  ACTIONS_CELL,
  ACTIONS_HEAD,
  CELL,
  HEAD,
  HEADER_ROW_GROUP,
  ROW,
} from './inCardTable.ts'

// Narrow rows: the reminder on top, then the actions.
const REMINDER_ROW = `${ROW} grid-cols-1`

interface ReminderTableProps<T extends { id: string }> {
  /** Header of the first column, e.g. "Reunión". */
  heading: string
  items: T[]
  /** What the row says: its title, date and markers. */
  renderMain: (item: T) => ReactNode
  /** Actions of one row: the main one visible, the rest in a menu. */
  renderActions: (item: T) => ReactNode
}

/** Same layout as `CustomerTable`, for meetings and payment reminders. */
function ReminderTable<T extends { id: string }>({
  heading,
  items,
  renderMain,
  renderActions,
}: ReminderTableProps<T>) {
  return (
    <div className="@container">
      <Table className="block @4xl:table">
        <TableHeader className={HEADER_ROW_GROUP}>
          <TableRow className="hover:bg-transparent">
            <TableHead className={HEAD}>{heading}</TableHead>
            <TableHead className={ACTIONS_HEAD}>Acciones</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody className="block @4xl:table-row-group">
          {items.map((item, index) => (
            <TableRow
              key={item.id}
              data-row={index}
              // Reachable from code, so "Mostrar más" can move the focus here.
              tabIndex={-1}
              style={{ '--stagger': index } as CSSProperties}
              className={REMINDER_ROW}
            >
              <th scope="row" className={`${CELL} text-left font-normal wrap-anywhere`}>
                {renderMain(item)}
              </th>

              <TableCell className={ACTIONS_CELL}>
                <div className={ACTIONS}>{renderActions(item)}</div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default ReminderTable
