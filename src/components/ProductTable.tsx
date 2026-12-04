import { PackageX, TriangleAlert } from 'lucide-react'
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
import { expiryStatus, type ExpiryStatus } from '../lib/date.ts'
import { expiryCounts, expiryDates, isLowStock } from '../lib/productStatus.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'

// Each row is a card in a narrow container and a table row in a wide one.
// Rows enter one after the other (`stagger`); cards also rise a little, table
// rows only fade. Keyed by product, so a row that stays while filtering does
// not enter again.
const ROW =
  'stagger grid animate-in grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-xl border bg-card px-4 pt-5 pb-3 shadow-xs transition-[box-shadow,background-color] duration-300 ease-out fill-mode-both fade-in-0 slide-in-from-bottom-2 hover:bg-card hover:shadow-md @4xl:table-row @4xl:rounded-none @4xl:border-0 @4xl:border-b @4xl:shadow-none @4xl:slide-in-from-bottom-0 @4xl:last:border-b-0 @4xl:even:bg-muted/30 @4xl:hover:bg-muted/70 @4xl:hover:shadow-none outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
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

/**
 * The cell shows the nearest date. When it is past, batches that expire soon
 * would go unseen, although the "Por vencer" filter finds the product. (An
 * expired date always comes before one that expires soon, so the reverse
 * cannot happen.)
 */
function otherBatchesText(nearest: ExpiryStatus, counts: { soon: number }) {
  if (nearest !== 'expired' || counts.soon === 0) return undefined
  return counts.soon === 1 ? '+1 lote por vencer' : `+${counts.soon} lotes por vencer`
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
              {/* Secondary columns get a share of the width; "Producto" takes the rest. */}
              <TableHead className={`${HEAD} w-12 text-right @4xl:pr-0 @min-[58rem]:pr-0`}>
                <span aria-hidden="true">#</span>
                <span className="sr-only">Número</span>
              </TableHead>
              <TableHead className={HEAD}>Producto</TableHead>
              <TableHead className={`${HEAD} w-[8%]`}>Marca</TableHead>
              <TableHead className={`${HEAD} w-[11%]`}>Categoría</TableHead>
              <TableHead className={`${HEAD} w-[13%]`}>Vencimiento</TableHead>
              <TableHead className={`${HEAD} w-[9%] text-right`}>Precio</TableHead>
              <TableHead className={`${HEAD} w-[9%] text-center`}>Cantidad</TableHead>
              <TableHead className={`${HEAD} w-px text-right @4xl:pr-5 @min-[58rem]:pr-5`}>Acciones</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="flex flex-col gap-3 @4xl:table-row-group">
            {products.map((product, index) => {
              const expiry = expiryDates(product).at(0)
              const otherBatches = expiry && otherBatchesText(expiryStatus(expiry), expiryCounts(product))
              const isOutOfStock = product.stock_quantity === 0
              const isLow = isLowStock(product)
              const number = index + 1

              return (
                <TableRow
                  key={product.id}
                  data-row={index}
                  // Reachable from code, so "Mostrar más" can move the focus here.
                  tabIndex={-1}
                  style={{ '--stagger': index } as CSSProperties}
                  className={ROW}
                >
                  <TableCell
                    className={`${CELL} ${TABLE_ONLY} text-right text-muted-foreground tabular-nums @4xl:pr-0 @min-[58rem]:pr-0`}
                  >
                    {number}
                  </TableCell>

                  <th
                    scope="row"
                    className={`${CELL} col-start-1 row-start-1 text-left font-semibold wrap-anywhere`}
                  >
                    {/* Long words break, but the column keeps a readable width. */}
                    <span className="block @4xl:min-w-36">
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

                  <TableCell className={`${CELL} col-start-1 row-start-4 mt-2 @4xl:mt-0 @4xl:min-w-28`}>
                    {expiry ? (
                      <span className="flex flex-col gap-1">
                        <ExpiryInfo date={expiry} prefixClassName={CARD_ONLY} />
                        {otherBatches && (
                          <span className="text-sm text-muted-foreground">{otherBatches}</span>
                        )}
                      </span>
                    ) : (
                      <Dash />
                    )}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-start-2 row-start-1 self-start text-right text-lg font-semibold text-primary tabular-nums @4xl:text-base @4xl:whitespace-nowrap`}
                  >
                    {formatCLP(product.sale_price)}
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-start-2 row-start-4 mt-2 justify-self-end text-right tabular-nums @4xl:mt-0 @4xl:text-center`}
                  >
                    <span className="flex flex-col items-end gap-1 @4xl:items-center">
                      {isOutOfStock && (
                        <Badge variant="outline" className={`text-sm ${BADGE_ENTER}`}>
                          <PackageX aria-hidden="true" />
                          Sin stock
                        </Badge>
                      )}
                      {isLow && (
                        <Badge variant="warning" className={`text-sm ${BADGE_ENTER}`}>
                          <TriangleAlert aria-hidden="true" />
                          Stock bajo
                        </Badge>
                      )}
                      <Badge
                        variant={isLow ? 'warning' : 'secondary'}
                        className={isLow ? 'text-sm' : 'bg-muted text-sm'}
                      >
                        <span className={CARD_ONLY}>Cantidad: </span>
                        {product.stock_quantity}
                      </Badge>
                    </span>
                  </TableCell>

                  <TableCell
                    className={`${CELL} col-span-2 row-start-5 mt-3 border-t pt-3 @4xl:mt-0 @4xl:w-px @4xl:border-t-0 @4xl:py-2 @4xl:pr-2 @min-[58rem]:pr-2`}
                  >
                    <div className="-mx-2 flex flex-wrap justify-end gap-0.5 @4xl:mx-0 @4xl:flex-nowrap @4xl:gap-1 @min-[58rem]:gap-1.5">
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
