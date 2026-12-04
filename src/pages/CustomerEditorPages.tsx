import { useCallback } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import LoadError from '../components/LoadError.tsx'
import NotFoundState from '../components/NotFoundState.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useCloseForm } from '../hooks/useCloseForm.ts'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import { paths } from '../lib/routes.ts'
import { getActiveCustomer } from '../services/customers.ts'
import CustomerFormPage from './CustomerFormPage.tsx'

export function NewCustomerPage() {
  const { customerListSearch, formRef } = useLayoutData()
  const navigate = useNavigate()
  const close = useCloseForm(paths.customers + customerListSearch)

  return (
    <CustomerFormPage
      ref={formRef}
      customer={null}
      onSaved={() => {
        // The search could hide the new customer, so it returns to the clean
        // list. Without a search or order, going back avoids a repeated entry
        // in the history.
        if (customerListSearch) navigate(paths.customers, { replace: true })
        else close()
      }}
      onCancel={close}
    />
  )
}

function EditCustomer({ id }: { id: string }) {
  const { customerListSearch, formRef } = useLayoutData()
  const close = useCloseForm(paths.customers + customerListSearch)
  const load = useCallback(() => getActiveCustomer(id), [id])
  // Loaded once: nothing reloads it while the form is open.
  const { state, retry } = useLoad(load)

  if (state.status === 'loading') {
    return (
      <LoadingStatus label="Cargando cliente…" className="mx-auto w-full max-w-2xl gap-5">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-80 rounded-xl" />
      </LoadingStatus>
    )
  }

  if (state.status === 'error') {
    return <LoadError message="No se pudo cargar el cliente." onRetry={retry} />
  }

  if (!state.data) {
    return (
      <NotFoundState
        title="Cliente no encontrado"
        message="Este cliente no existe o está desactivado. Si lo desactivaste, puedes reactivarlo en Clientes desactivados."
        to={paths.customers}
        action="Ir a la lista de clientes"
      />
    )
  }

  return (
    <CustomerFormPage ref={formRef} customer={state.data} onSaved={close} onCancel={close} />
  )
}

export function EditCustomerPage() {
  const { id = '' } = useParams()
  // Each customer gets its own form state.
  return <EditCustomer key={id} id={id} />
}
