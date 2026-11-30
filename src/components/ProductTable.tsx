import type { ReactNode } from 'react'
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
import { nearestExpiry } from '../lib/date.ts'
import type { ProductWithNames } from '../types/product.ts'
import ExpiryInfo from './ExpiryInfo.tsx'

// Each row is a card in a narrow container and a table row in a wide one.
const ROW =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-xl border bg-card p-4 shadow-xs hover:bg-card @4xl:table-row @4xl:rounded-none @4xl:border-0 @4xl:border-b @4xl:shadow-none @4xl:last:border-b-0 @4xl:hover:bg-muted/60'
const CELL = 'block min-w-0 p-0 @4xl:table-cell @4xl:px-2 @4xl:py-3'
// Shown only in cards, where there are no column headers.
const CARD_ONLY = '@4xl:hidden'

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
  /** Buttons or links of one product. */
  renderActions: (product: ProductWithNames) => ReactNode
}

function ProductTable({ products, renderActions }: ProductTableProps) {
  return (
    <div className="@container">
      <div className="@4xl:overflow-hidden @4xl:rounded-xl @4xl:border @4xl:bg-card @4xl:shadow-xs">
        <Table className="block @4xl:table">
          <TableHeader className="hidden bg-muted text-muted-foreground @4xl:table-header-group">
            <TableRow className="hover:bg-transparent">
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
            {products.map((product) => {
              const expiry = nearestExpiry(product.batches)
              const isOutOfStock = product.stock_quantity === 0

              return (
                <TableRow key={product.id} className={ROW}>
                  <th
                    scope="row"
                    className={`${CELL} col-start-1 row-start-1 text-left font-semibold wrap-anywhere`}
                  >
                    {/* Long words break, but the column keeps a readable width. */}
                    <span className="block @4xl:min-w-40">{product.name}</span>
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
                    <Badge
                      variant={isOutOfStock ? 'warning' : 'secondary'}
                      className={isOutOfStock ? 'text-sm' : 'bg-muted text-sm'}
                    >
                      <span className={CARD_ONLY}>Cantidad: </span>
                      {product.stock_quantity}
                    </Badge>
                  </TableCell>

                  <TableCell className={`${CELL} col-span-2 row-start-5 mt-3 @4xl:mt-0`}>
                    <div className="flex flex-wrap gap-2 *:flex-1 @4xl:justify-end @4xl:*:flex-none @min-[59rem]:flex-nowrap">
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
