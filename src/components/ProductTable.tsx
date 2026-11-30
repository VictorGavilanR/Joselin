import { TriangleAlert } from 'lucide-react'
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
import { BADGE_ENTER } from '../lib/motion.ts'
import { nearestExpiry } from '../lib/date.ts'
import { isLowStock } from '../lib/productStatus.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'

// Each row is a card in a narrow container and a table row in a wide one.
// Rows enter one after the other (`stagger`); cards also rise a little, table
// rows only fade. Keyed by product, so a row that stays while filtering does
// not enter again.
const ROW =
  'stagger grid animate-in grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-4 shadow-xs transition-[box-shadow,background-color] duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:bg-card hover:shadow-md @4xl:table-row @4xl:rounded-none @4xl:border-0 @4xl:border-b @4xl:shadow-none @4xl:slide-in-from-bottom-0 @4xl:last:border-b-0 @4xl:hover:bg-muted/60 @4xl:hover:shadow-none'
const CELL = 'block min-w-0 p-0 @4xl:table-cell @4xl:px-2 @4xl:py-3'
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

interface ProductTableProps {
  products: ProductWithNames[]
  /** Actions of one product, usually `RowAction`s. */
  renderActions: (product: ProductWithNames) => ReactNode
}

function ProductTable({ products, renderActions }: ProductTableProps) {
  return (
    <div className="@container">
      <div className="@4xl:overflow-hidden @4xl:rounded-xl @4xl:border @4xl:bg-card @4xl:shadow-xs">
        <Table className="block @4xl:table">
          <TableHeader className="hidden bg-muted text-muted-foreground @4xl:table-header-group">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 px-2 text-right text-inherit">
                <span aria-hidden="true">#</span>
                <span className="sr-only">Número</span>
              </TableHead>
              <TableHead className="px-2 text-inherit">Producto</TableHead>
              <TableHead className="px-2 text-inherit">Marca</TableHead>
              <TableHead className="px-2 text-inherit">Categoría</TableHead>
              <TableHead className="px-2 text-inherit">Vencimiento</TableHead>
              <TableHead className="px-2 text-right text-inherit">Precio</TableHead>
              <TableHead className="px-2 text-right text-inherit">Cantidad</TableHead>
              <TableHead className="px-2 text-right text-inherit">Acciones</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="flex flex-col gap-3 @4xl:table-row-group">
            {products.map((product, index) => {
              const expiry = nearestExpiry(product.batches)
              const isOutOfStock = product.stock_quantity === 0
              const isLow = isLowStock(product)
              const number = index + 1

              return (
                <TableRow
                  key={product.id}
                  style={{ '--stagger': index } as CSSProperties}
                  className={ROW}
                >
                  <TableCell
                    className={`${CELL} ${TABLE_ONLY} text-right text-muted-foreground tabular-nums`}
                  >
                    {number}
                  </TableCell>

                  <th
                    scope="row"
                    className={`${CELL} col-start-1 row-start-1 text-left font-semibold wrap-anywhere`}
                  >
                    {/* Long words break, but the column keeps a readable width. */}
                    <span className="block @4xl:min-w-40">
                      <span className={`mr-1.5 font-normal text-muted-foreground tabular-nums ${CARD_ONLY}`}>
                        {number}.
                      </span>
                      {product.name}
                    </span>
                  </th>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-2 text-sm break-words text-muted-foreground`}
                  >
                    <span className={CARD_ONLY}>Marca: </span>
                    {product.brand.name}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-3 text-sm break-words text-muted-foreground ${product.category ? '' : 'hidden'}`}
                  >
                    {product.category ? (
                      <>
                        <span className={CARD_ONLY}>Categoría: </span>
                        {product.category.name}
                      </>
                    ) : (
                      <Dash />
                    )}
                  </TableCell>

                  <TableCell className={`${CELL} col-start-1 row-start-4 mt-2 @4xl:mt-0`}>
                    {expiry ? (
                      <ExpiryInfo date={expiry} prefixClassName={CARD_ONLY} />
                    ) : (
                      <Dash />
                    )}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-start-2 row-start-1 self-start text-right text-lg font-semibold text-primary tabular-nums @4xl:text-base`}
                  >
                    {formatCLP(product.sale_price)}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-start-2 row-start-4 mt-2 justify-self-end text-right tabular-nums @4xl:mt-0`}
                  >
                    <span className="flex flex-col items-end gap-1">
                      {isLow && (
                        <Badge variant="warning" className={`text-sm ${BADGE_ENTER}`}>
                          <TriangleAlert aria-hidden="true" />
                          Stock bajo
                        </Badge>
                      )}
                      <Badge
                        variant={isOutOfStock || isLow ? 'warning' : 'secondary'}
                        className={isOutOfStock || isLow ? 'text-sm' : 'bg-muted text-sm'}
                      >
                        <span className={CARD_ONLY}>Cantidad: </span>
                        {product.stock_quantity}
                      </Badge>
                    </span>
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-5 mt-3 border-t pt-2 @4xl:mt-0 @4xl:border-t-0 @4xl:py-1 @4xl:pr-2`}
                  >
                    <div className="-mx-2 flex flex-wrap justify-end gap-0.5 @4xl:mx-0 @4xl:gap-1 @4xl:flex-nowrap">
                      {renderActions(product)}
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

export default ProductTable
