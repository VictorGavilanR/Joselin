import { useCallback } from 'react'
import { useParams } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import LoadError from '../components/LoadError.tsx'
import NotFoundState from '../components/NotFoundState.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useCloseForm } from '../hooks/useCloseForm.ts'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useLoad, type LoadState } from '../hooks/useLoad.ts'
import { paths } from '../lib/routes.ts'
import { getMeeting, getPaymentReminder } from '../services/reminders.ts'
import MeetingFormPage from './MeetingFormPage.tsx'
import PaymentFormPage from './PaymentFormPage.tsx'

/** Loading, error and not-found states of an edit page; `null` once loaded. */
function EditState<T>({
  state,
  retry,
  loading,
  error,
  notFound,
}: {
  state: LoadState<T | null>
  retry: () => void
  loading: string
  error: string
  notFound: { title: string; message: string; to: string; action: string }
}) {
  if (state.status === 'loading') {
    return (
      <LoadingStatus label={loading} className="mx-auto w-full max-w-2xl gap-5">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-80 rounded-xl" />
      </LoadingStatus>
    )
  }

  if (state.status === 'error') return <LoadError message={error} onRetry={retry} />

  return <NotFoundState {...notFound} />
}

export function NewMeetingPage() {
  const { formRef } = useLayoutData()
  const close = useCloseForm(paths.meetings)
  return <MeetingFormPage ref={formRef} meeting={null} onSaved={close} onCancel={close} />
}

function EditMeeting({ id }: { id: string }) {
  const { formRef } = useLayoutData()
  const close = useCloseForm(paths.meetings)
  const load = useCallback(() => getMeeting(id), [id])
  // Loaded once: nothing reloads it while the form is open.
  const { state, retry } = useLoad(load)

  if (state.status !== 'ready' || !state.data) {
    return (
      <EditState
        state={state}
        retry={retry}
        loading="Cargando reunión…"
        error="No se pudo cargar la reunión."
        notFound={{
          title: 'Reunión no encontrada',
          message: 'Esta reunión no existe o fue eliminada.',
          to: paths.meetings,
          action: 'Ir a las reuniones',
        }}
      />
    )
  }

  return <MeetingFormPage ref={formRef} meeting={state.data} onSaved={close} onCancel={close} />
}

export function EditMeetingPage() {
  const { id = '' } = useParams()
  // Each meeting gets its own form state.
  return <EditMeeting key={id} id={id} />
}

export function NewPaymentPage() {
  const { formRef } = useLayoutData()
  const close = useCloseForm(paths.payments)
  return <PaymentFormPage ref={formRef} payment={null} onSaved={close} onCancel={close} />
}

function EditPayment({ id }: { id: string }) {
  const { formRef } = useLayoutData()
  const close = useCloseForm(paths.payments)
  const load = useCallback(() => getPaymentReminder(id), [id])
  // Loaded once: nothing reloads it while the form is open.
  const { state, retry } = useLoad(load)

  if (state.status !== 'ready' || !state.data) {
    return (
      <EditState
        state={state}
        retry={retry}
        loading="Cargando pago…"
        error="No se pudo cargar el pago."
        notFound={{
          title: 'Pago no encontrado',
          message: 'Este pago no existe o fue eliminado.',
          to: paths.payments,
          action: 'Ir a los pagos',
        }}
      />
    )
  }

  return <PaymentFormPage ref={formRef} payment={state.data} onSaved={close} onCancel={close} />
}

export function EditPaymentPage() {
  const { id = '' } = useParams()
  // Each payment gets its own form state.
  return <EditPayment key={id} id={id} />
}
