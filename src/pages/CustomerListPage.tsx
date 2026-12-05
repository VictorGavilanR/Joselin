import { Archive, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import CustomerFiltersBar from '../components/CustomerFiltersBar.tsx'
import CustomerList from '../components/CustomerList.tsx'
import DeactivateDialog from '../components/DeactivateDialog.tsx'
import { CUSTOMER_DEACTIVATION } from '../components/deactivation.ts'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import {
  customerFiltersFromParams,
  hasDebt,
  customerFiltersToSearch,
  NO_CUSTOMER_FILTERS,
  type CustomerFilters,
} from '../lib/customerFilters.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import { listCustomerBalances } from '../services/payments.ts'
import type { Customer } from '../types/customer.ts'

const activeText = (count: number) =>
  count === 1 ? '1 cliente activo' : `${count} clientes activos`

function CustomerListPage() {
  const { customers } = useLayoutData()
  // Loaded each time the list opens, so a payment recorded in a customer's
  // page shows on the way back.
  const balances = useLoad(listCustomerBalances)
  // The address holds the search and the order, so they survive a reload and
  // the way back from a form, and can be shared.
  const [searchParams] = useSearchParams()
  const filters = customerFiltersFromParams(searchParams)
  const navigate = useNavigate()
  // The customer stays set while the dialog closes.
  const [target, setTarget] = useState<Customer | null>(null)
  const [isAsking, setIsAsking] = useState(false)
  // Confirmed by the server, so hidden without waiting for the reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const isRowGone = useRef(false)

  const { state } = customers
  const shown =
    state.status === 'ready'
      ? { ...state, data: state.data.filter((customer) => !removedIds.includes(customer.id)) }
      : state

  const balanceState = balances.state
  const debtCount =
    shown.status === 'ready' && balanceState.status === 'ready'
      ? shown.data.filter((customer) => hasDebt(customer, balanceState.data)).length
      : null

  function changeFilters(next: CustomerFilters) {
    // Replace: typing a search must not fill the history. Sync, so the search
    // field shows each key at once and keeps its cursor.
    navigate({ search: customerFiltersToSearch(next) }, { replace: true, flushSync: true })
  }

  // The button goes away with the search and "Con deuda"; the search is where
  // to start again.
  function clearFilters() {
    changeFilters({ ...NO_CUSTOMER_FILTERS, sort: filters.sort })
    searchRef.current?.focus()
  }

  function handleDeactivated() {
    isRowGone.current = true
    setIsAsking(false)
    if (target) setRemovedIds((ids) => [...ids, target.id])
    // Also updates the customers of the new sale.
    customers.refresh()
  }

  // After deactivating, the row and its button are gone; keep the focus on the
  // list. Returning the container would focus its first control.
  function finalFocus() {
    if (!isRowGone.current) return true
    contentRef.current?.focus({ preventScroll: true })
    return false
  }

  return (
    <>
      <PageHeader
        title="Lista de clientes"
        detail={shown.status === 'ready' ? activeText(shown.data.length) : undefined}
      >
        {/* On phones the main action goes first, and both fill the width. */}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Link
            to={paths.inactiveCustomers}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            <Archive aria-hidden="true" />
            Ver desactivados
          </Link>
          <Link to={paths.newCustomer} state={FROM_LIST} className={buttonVariants({ size: 'lg' })}>
            <UserPlus aria-hidden="true" />
            Añadir cliente
          </Link>
        </div>
      </PageHeader>

      <OfflineNotice />

      <section
        aria-label="Clientes"
        className="@container overflow-hidden rounded-xl border bg-card shadow-xs"
      >
        <CustomerFiltersBar
          filters={filters}
          onChange={changeFilters}
          searchRef={searchRef}
          debtCount={debtCount}
        />

        <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
          <CustomerList
            customers={shown}
            balances={balanceState}
            filters={filters}
            onRetry={customers.retry}
            onRetryBalances={balances.retry}
            onClearFilters={clearFilters}
            onDeactivate={(customer) => {
              isRowGone.current = false
              setTarget(customer)
              setIsAsking(true)
            }}
          />
        </div>
      </section>

      <DeactivateDialog
        subject={CUSTOMER_DEACTIVATION}
        item={target}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onDeactivated={handleDeactivated}
        // Shows what the server has.
        onUnconfirmed={customers.refresh}
        onNotFound={customers.refresh}
        finalFocus={finalFocus}
      />
    </>
  )
}

export default CustomerListPage
