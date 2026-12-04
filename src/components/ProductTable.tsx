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

// The table sits inside a bordered card (`bg-card`), which draws the frame.
// Each row is a block separated by a border in a narrow container and a table
// row in a wide one. Rows enter one after the other (`stagger`); keyed by
// product, so a row that stays while filtering does not enter again.
const ROW =
  'stagger grid animate-in grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 border-b px-4 pt-4 pb-2 duration-300 ease-out fill-mode-both fade-in-0 last:border-b-0 hover:bg-transparent @4xl:table-row @4xl:hover:bg-muted/50 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
// Horizontal padding shared by headers and cells.
const PAD_X = '@4xl:px-3 @min-[58rem]:px-4 @4xl:first:pl-5'
const CELL = `block min-w-0 p-0 @4xl:table-cell @4xl:py-3.5 @4xl:align-middle ${PAD_X}`
const HEAD = `h-11 ${PAD_X} text-xs font-semibold tracking-wide text-inherit uppercase`
// Shown only in narrow rows, where there are no column headers.
const CARD_ONLY = '@4xl:hidden'
// Shown only in the table.
const TABLE_ONLY = 'hidden @4xl:table-cell'

/** Marks an empty column. */
function Dash() {
  return (
    <span aria-hidden="true" className="text-muted-foreground">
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

/** "Sin stock" or "Stock bajo", if any. */
function StockBadge({ product }: { product: ProductWithNames }) {
  if (product.stock_quantity === 0) {
    return (
      <Badge variant="outline" className={`text-sm ${BADGE_ENTER}`}>
        <PackageX aria-hidden="true" />
        Sin stock
      </Badge>
    )
  }
  if (isLowStock(product)) {
    return (
      <Badge variant="warning" className={`text-sm ${BADGE_ENTER}`}>
        <TriangleAlert aria-hidden="true" />
        Stock bajo
      </Badge>
    )
  }
  return null
}

interface ProductTableProps {
  products: ProductWithNames[]
  /** Actions of one product: the main one visible, the rest in a menu. */
  renderActions: (product: ProductWithNames) => ReactNode
}

function ProductTable({ products, renderActions }: ProductTableProps) {
  return (
    <div className="@container">
      <Table className="block @4xl:table">
        <TableHeader className="hidden border-b bg-muted/50 text-muted-foreground @4xl:table-header-group">
          <TableRow className="hover:bg-transparent">
            {/* Secondary columns get a share of the width; "Producto" takes the rest. */}
            <TableHead className={HEAD}>Producto</TableHead>
            <TableHead className={`${HEAD} w-[16%]`}>Stock</TableHead>
            <TableHead className={`${HEAD} w-[20%]`}>Vencimiento</TableHead>
            <TableHead className={`${HEAD} w-[11%] text-right`}>Precio</TableHead>
            <TableHead className={`${HEAD} w-px text-right @4xl:pr-5 @min-[58rem]:pr-5`}>
              Acciones
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody className="block @4xl:table-row-group">
          {products.map((product, index) => {
            const expiry = expiryDates(product).at(0)
            const otherBatches = expiry && otherBatchesText(expiryStatus(expiry), expiryCounts(product))
            const meta = product.category
              ? `${product.brand.name} · ${product.category.name}`
              : product.brand.name

            return (
              <TableRow
                key={product.id}
                data-row={index}
                // Reachable from code, so "Mostrar más" can move the focus here.
                tabIndex={-1}
                style={{ '--stagger': index } as CSSProperties}
                className={ROW}
              >
                <th
                  scope="row"
                  className={`${CELL} col-start-1 row-start-1 text-left font-normal wrap-anywhere`}
                >
                  {/* Long words break, but the column keeps a readable width. */}
                  <span className="block font-semibold @4xl:min-w-36">{product.name}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{meta}</span>
                </th>

                <TableCell className={`${CELL} ${TABLE_ONLY}`}>
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-bold tabular-nums">{product.stock_quantity}</span>
                    <StockBadge product={product} />
                  </span>
                </TableCell>

                <TableCell className={`${CELL} ${TABLE_ONLY}`}>
                  {expiry ? (
                    <span className="flex flex-col gap-1">
                      <ExpiryInfo date={expiry} prefixClassName="hidden" />
                      {otherBatches && (
                        <span className="text-sm text-muted-foreground">{otherBatches}</span>
                      )}
                    </span>
                  ) : (
                    <Dash />
                  )}
                </TableCell>

                <TableCell
                  className={`${CELL} col-start-2 row-start-1 text-right text-lg font-semibold tabular-nums @4xl:text-base @4xl:whitespace-nowrap`}
                >
                  {formatCLP(product.sale_price)}
                </TableCell>

                {/* Narrow rows gather the stock and the expiry in one line of badges. */}
                <TableCell className={`${CELL} ${CARD_ONLY} col-span-2 row-start-2`}>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="bg-muted text-sm tabular-nums">
                      <span aria-hidden="true">{product.stock_quantity} u.</span>
                      <span className="sr-only">
                        {product.stock_quantity === 1 ? '1 unidad' : `${product.stock_quantity} unidades`}
                      </span>
                    </Badge>
                    <StockBadge product={product} />
                    {expiry && <ExpiryInfo date={expiry} isCompact />}
                    {otherBatches && (
                      <span className="basis-full text-sm text-muted-foreground">{otherBatches}</span>
                    )}
                  </span>
                </TableCell>

                <TableCell
                  className={`${CELL} col-span-2 row-start-3 border-t pt-2 @4xl:w-px @4xl:border-t-0 @4xl:py-2 @4xl:pr-3 @min-[58rem]:pr-3`}
                >
                  <div className="-mx-2 flex items-center gap-1 @4xl:mx-0 @4xl:justify-end">
                    {renderActions(product)}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export default ProductTable
