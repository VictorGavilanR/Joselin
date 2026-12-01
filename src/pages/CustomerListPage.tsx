import { Archive, Pencil, Search, SearchX, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import CustomerTable from '../components/CustomerTable.tsx'
import DeactivateDialog from '../components/DeactivateDialog.tsx'
import { CUSTOMER_DEACTIVATION } from '../components/deactivation.ts'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { EmptyList } from '../components/ProductList.tsx'
import RowAction from '../components/RowAction.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { matchesSearch } from '../lib/search.ts'
import { listActiveCustomers } from '../services/customers.ts'
import type { Customer } from '../types/customer.ts'

function CustomerListPage() {
  const { customerQuery: query, setCustomerQuery } = useLayoutData()
  const { state, retry, refresh } = useLoad(listActiveCustomers)
  // The customer stays set while the dialog closes.
  const [target, setTarget] = useState<Customer | null>(null)
  const [isAsking, setIsAsking] = useState(false)
  // Confirmed by the server, so hidden without waiting for the reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const isRowGone = useRef(false)

  const customers =
    state.status === 'ready'
      ? state.data.filter((customer) => !removedIds.includes(customer.id))
      : []
  const matches = customers.filter((customer) => matchesSearch(customer.name, query))

  return (
    <>
      <PageHeader title="Clientas">
        <Link to={paths.newCustomer} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
          <UserPlus aria-hidden="true" />
          Añadir clienta
        </Link>
      </PageHeader>

      <OfflineNotice />

      <div role="search" aria-label="Buscar clientas" className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Buscar clienta por nombre"
          placeholder="Buscar clienta por nombre"
          value={query}
          onChange={(event) => setCustomerQuery(event.target.value)}
          className="pl-11"
        />
      </div>

      <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
        {state.status === 'loading' && (
          <LoadingStatus label="Cargando clientas…">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-24 rounded-xl" />
            ))}
          </LoadingStatus>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudieron cargar las clientas." onRetry={retry} />
        )}

        {state.status === 'ready' && customers.length === 0 && (
          <EmptyList icon={UserPlus}>Todavía no hay clientas. Agrega la primera.</EmptyList>
        )}

        {customers.length > 0 && matches.length === 0 && (
          <div role="status">
            <EmptyList icon={SearchX}>No hay clientas con ese nombre.</EmptyList>
          </div>
        )}

        {matches.length > 0 && (
          <CustomerTable
            customers={matches}
            renderActions={(customer) => (
              <>
                <RowAction
                  label="Editar"
                  ariaLabel={`Editar ${customer.name}`}
                  icon={Pencil}
                  to={paths.customer(customer.id)}
                  linkState={FROM_LIST}
                />
                <RowAction
                  label="Desactivar"
                  ariaLabel={`Desactivar ${customer.name}`}
                  icon={Archive}
                  onClick={() => {
                    isRowGone.current = false
                    setTarget(customer)
                    setIsAsking(true)
                  }}
                />
              </>
            )}
          />
        )}
      </div>

      <DeactivateDialog
        subject={CUSTOMER_DEACTIVATION}
        item={target}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onDeactivated={() => {
          isRowGone.current = true
          setIsAsking(false)
          if (target) setRemovedIds((ids) => [...ids, target.id])
        }}
        // Shows what the server has.
        onUnconfirmed={refresh}
        // After deactivating, the row and its button are gone; keep the focus
        // on the list. Returning the container would focus its first control.
        finalFocus={() => {
          if (!isRowGone.current) return true
          contentRef.current?.focus({ preventScroll: true })
          return false
        }}
      />
    </>
  )
}

export default CustomerListPage
