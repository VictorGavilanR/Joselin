import { ArchiveRestore, UserX } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import CustomerTable from '../components/CustomerTable.tsx'
import EmptyList from '../components/EmptyList.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import RowAction from '../components/RowAction.tsx'
import {
  CUSTOMER_GONE_ERROR,
  OFFLINE_ERROR,
  SESSION_ENDED_ERROR,
  showUnconfirmedError,
} from '../components/saveFeedback.ts'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import { listInactiveCustomers, setCustomerActive } from '../services/customers.ts'
import type { WriteResult } from '../services/saveResult.ts'
import type { Customer } from '../types/customer.ts'

const REJECTED_ERROR = 'No se pudo reactivar al cliente. Inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se reactivó. Revisa tu conexión y la lista de clientes antes de intentarlo de nuevo.'

function DeactivatedCustomersPage() {
  const activeCustomers = useLayoutData().customers
  const { state, retry, refresh } = useLoad(listInactiveCustomers)
  const [savingId, setSavingId] = useState<string | null>(null)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  // Reactivated, as confirmed by the server: hidden without a reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)

  async function reactivate({ id }: Customer) {
    if (isLocked.current) return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setSavingId(id)

    let result: WriteResult
    try {
      result = await setCustomerActive(id, true)
    } catch {
      result = 'unconfirmed'
    }

    const toastId = `unconfirmed-reactivate-customer-${id}`

    if (result === 'saved') {
      toast.dismiss(toastId)
      toast.success('Cliente reactivado')
      setRemovedIds((ids) => [...ids, id])
      // The row and its button are gone; keep the focus on the list.
      contentRef.current?.focus({ preventScroll: true })
    } else if (result === 'not-found') {
      toast.error(CUSTOMER_GONE_ERROR)
      refresh()
    } else if (result === 'no-session') {
      toast.error(SESSION_ENDED_ERROR)
    } else if (result === 'rejected') {
      toast.error(REJECTED_ERROR)
    } else {
      showUnconfirmedError(toastId, UNCONFIRMED_ERROR)
      // Shows what the server has.
      refresh()
    }

    // The customer list and the new sale show the active ones.
    if (result === 'saved' || result === 'unconfirmed') activeCustomers.refresh()

    isLocked.current = false
    setSavingId(null)
  }

  const customers =
    state.status === 'ready'
      ? state.data.filter((customer) => !removedIds.includes(customer.id))
      : []

  return (
    <>
      <PageHeader title="Clientes desactivados" detail="No aparecen en la lista de clientes." />

      <OfflineNotice />

      <div ref={contentRef} tabIndex={-1} className="focus:outline-none">
        {state.status === 'loading' && (
          <LoadingStatus label="Cargando clientes desactivados…">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-20 rounded-xl" />
            ))}
          </LoadingStatus>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudieron cargar los clientes desactivados." onRetry={retry} />
        )}

        {state.status === 'ready' && customers.length === 0 && (
          <EmptyList icon={UserX}>No hay clientes desactivados.</EmptyList>
        )}

        {customers.length > 0 && (
          <section
            aria-label="Clientes desactivados"
            className="overflow-hidden rounded-xl border bg-card shadow-xs"
          >
            <CustomerTable
              customers={customers}
              renderActions={(customer) => (
                <RowAction
                  label={savingId === customer.id ? 'Reactivando…' : 'Reactivar'}
                  ariaLabel={`Reactivar ${customer.name}`}
                  icon={ArchiveRestore}
                  isBusy={savingId === customer.id}
                  onClick={() => reactivate(customer)}
                  // One at a time.
                  disabled={savingId !== null}
                  alwaysShowLabel
                  className="flex-1 @4xl:flex-none"
                />
              )}
            />
          </section>
        )}
      </div>
    </>
  )
}

export default DeactivatedCustomersPage
