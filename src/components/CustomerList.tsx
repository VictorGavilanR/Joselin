import { Archive, Pencil, SearchX, UserPlus } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { LoadState } from '../hooks/useLoad.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { useShowMore } from '../hooks/useShowMore.ts'
import {
  hasCustomerFilters,
  matchesCustomer,
  sortCustomers,
  type CustomerFilters,
} from '../lib/customerFilters.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { Customer } from '../types/customer.ts'
import CustomerTable from './CustomerTable.tsx'
import EmptyList from './EmptyList.tsx'
import { IN_CARD } from './inCardTable.ts'
import { ListCountBar, ShowMoreButton } from './ListPaging.tsx'
import LoadError from './LoadError.tsx'
import RowAction from './RowAction.tsx'
import RowActionsMenu from './RowActionsMenu.tsx'
import { LoadingStatus } from './Spinner.tsx'

const customerCount = (count: number) => (count === 1 ? '1 cliente' : `${count} clientes`)

interface CustomerListProps {
  customers: LoadState<Customer[]>
  filters: CustomerFilters
  onRetry: () => void
  /** Clears the search, keeping the order. */
  onClearFilters: () => void
  onDeactivate: (customer: Customer) => void
}

/** States, count, rows and "Mostrar más" of the customer list's card. */
function CustomerList({
  customers,
  filters,
  onRetry,
  onClearFilters,
  onDeactivate,
}: CustomerListProps) {
  const isOnline = useOnlineStatus()
  // Back to the first page when the search or the order changes.
  const { limit, showMore, listRef } = useShowMore(JSON.stringify(filters))

  if (customers.status === 'loading') {
    return (
      <div className="p-4">
        <LoadingStatus label="Cargando clientes…">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-16 rounded-lg" />
          ))}
        </LoadingStatus>
      </div>
    )
  }

  if (customers.status === 'error') {
    return (
      <div className="p-4">
        <LoadError message="No se pudieron cargar los clientes." onRetry={onRetry} />
      </div>
    )
  }

  if (customers.data.length === 0) {
    return (
      <EmptyList icon={UserPlus} className={IN_CARD}>
        Todavía no hay clientes. Agrega el primero.
      </EmptyList>
    )
  }

  const total = customers.data.length
  const matches = sortCustomers(
    customers.data.filter((customer) => matchesCustomer(customer, filters.query)),
    filters.sort,
  )
  const shown = matches.slice(0, limit)
  const isFiltered = hasCustomerFilters(filters)

  return (
    <div ref={listRef}>
      <ListCountBar
        count={isFiltered ? `${matches.length} de ${customerCount(total)}` : customerCount(total)}
        onClear={isFiltered ? onClearFilters : undefined}
      />

      {matches.length === 0 ? (
        <div role="status">
          <EmptyList icon={SearchX} className={IN_CARD}>
            No hay clientes con esa búsqueda.
          </EmptyList>
        </div>
      ) : (
        <CustomerTable
          customers={shown}
          renderActions={(customer) => (
            <>
              <RowAction
                label="Editar"
                ariaLabel={`Editar ${customer.name}`}
                icon={Pencil}
                to={paths.customer(customer.id)}
                linkState={FROM_LIST}
                alwaysShowLabel
                className="flex-1 @4xl:flex-none"
              />
              <RowActionsMenu
                itemName={customer.name}
                isOffline={!isOnline}
                actions={[
                  {
                    label: 'Desactivar',
                    icon: Archive,
                    disabled: !isOnline,
                    onSelect: () => onDeactivate(customer),
                  },
                ]}
              />
            </>
          )}
        />
      )}

      <ShowMoreButton remaining={matches.length - shown.length} onClick={showMore} />
    </div>
  )
}

export default CustomerList
