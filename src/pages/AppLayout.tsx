import { use, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { matchPath, Outlet, useBlocker, useLocation, useMatches, type UIMatch } from 'react-router'
import { toast } from 'sonner'
import AppShell from '../components/AppShell.tsx'
import DiscardDialog from '../components/DiscardDialog.tsx'
import NotificationsMenu from '../components/NotificationsMenu.tsx'
import ProfilePhotoDialog from '../components/ProfilePhotoDialog.tsx'
import SignOutDialog from '../components/SignOutDialog.tsx'
import { useAvatarUrl } from '../hooks/useAvatarUrl.ts'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'
import type { LayoutData } from '../hooks/useLayoutData.ts'
import { useLoad } from '../hooks/useLoad.ts'
import type { FormHandle } from '../lib/leaveGuard.ts'
import { paths } from '../lib/routes.ts'
import { supabase } from '../lib/supabase.ts'
import { UserContext } from '../lib/userContext.ts'
import { listActiveCustomers } from '../services/customers.ts'
import { listActiveProducts } from '../services/products.ts'
import { listMeetings, listPaymentReminders } from '../services/reminders.ts'

const SAVING_ERROR = 'Espera a que termine de guardarse antes de salir.'

/** Forms that change stock: new and edit product, and the new sale. */
const isFormPath = (path: string) =>
  path === paths.newSale ||
  (matchPath('/inventario/:id', path) !== null &&
    matchPath(paths.inactiveProducts, path) === null &&
    matchPath(paths.categories, path) === null)

/** New and edit customer. */
const isCustomerFormPath = (path: string) =>
  matchPath('/clientes/:id', path) !== null && matchPath(paths.inactiveCustomers, path) === null

/** New and edit meeting. */
const isMeetingFormPath = (path: string) => matchPath('/recordatorios/reuniones/:id', path) !== null

/** New and edit payment reminder. */
const isPaymentFormPath = (path: string) => matchPath('/recordatorios/pagos/:id', path) !== null

/** The title set in the router's `handle` of the deepest matched route. */
function pageTitle(matches: UIMatch[]) {
  const handle = matches.at(-1)?.handle as { title?: string } | undefined
  return handle?.title
}

/** Shell around every signed-in page. Guards the open form on the way out. */
function AppLayout() {
  // Rendered only with a session, so the user is always there.
  const user = use(UserContext)!
  const avatarUrl = useAvatarUrl(user.avatarPath)
  const [isPhotoDialogOpen, setIsPhotoDialogOpen] = useState(false)
  const { pathname, search } = useLocation()
  useDocumentTitle(pageTitle(useMatches()))
  const products = useLoad(listActiveProducts)
  // The list keeps its filters in the address; remembered here for the forms.
  const [productListSearch, setProductListSearch] = useState(
    pathname === paths.products ? search : '',
  )
  if (pathname === paths.products && search !== productListSearch) setProductListSearch(search)
  const customers = useLoad(listActiveCustomers)
  const [customerListSearch, setCustomerListSearch] = useState(
    pathname === paths.customers ? search : '',
  )
  if (pathname === paths.customers && search !== customerListSearch) {
    setCustomerListSearch(search)
  }
  // Shared by their lists, the home page and the notifications.
  const meetings = useLoad(listMeetings)
  const payments = useLoad(listPaymentReminders)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const formRef = useRef<FormHandle>(null)
  const mainRef = useRef<HTMLElement>(null)
  const [isAskingToDiscard, setIsAskingToDiscard] = useState(false)
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false)
  // A second click while the dialog is closing must not answer again.
  const isAwaitingAnswer = useRef(false)
  const previousPath = useRef(pathname)

  const leaveStatus = () => formRef.current?.getLeaveStatus() ?? 'clean'

  // Links and the browser's back and forward buttons all pass through here.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname && leaveStatus() !== 'clean',
  )

  function showSavingError() {
    toast.error(SAVING_ERROR, { id: 'leave-blocked' })
  }

  function askToDiscard() {
    isAwaitingAnswer.current = true
    setIsAskingToDiscard(true)
  }

  useEffect(() => {
    if (blocker.state !== 'blocked') return

    const status = formRef.current?.getLeaveStatus() ?? 'clean'
    if (status === 'unsaved') {
      askToDiscard()
    } else if (status === 'saving') {
      showSavingError()
      blocker.reset()
    } else {
      blocker.proceed()
    }
  }, [blocker])

  // Before the paint, so the new page never shows what was there before.
  useLayoutEffect(() => {
    const previous = previousPath.current
    if (previous === pathname) return
    previousPath.current = pathname

    // Leaving a form reloads, to show its changes. The list stays on screen
    // meanwhile, so the way back shows no skeleton.
    if (isFormPath(previous)) products.refresh()
    if (isCustomerFormPath(previous)) customers.refresh()
    if (isMeetingFormPath(previous)) meetings.refresh()
    if (isPaymentFormPath(previous)) payments.refresh()

    mainRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname, products, customers, meetings, payments])

  async function signOut() {
    setIsSigningOut(true)

    // Local scope clears this device's session even without a connection.
    const { error } = await supabase.auth.signOut({ scope: 'local' })

    if (error) toast.error('No se pudo cerrar la sesión. Inténtalo de nuevo.')
    setIsSigningOut(false)
  }

  // Signing out is not a navigation, so the blocker does not see it. With
  // unsaved changes the discard question is the only one asked.
  function requestSignOut() {
    const status = leaveStatus()

    if (status === 'saving') showSavingError()
    else if (status === 'unsaved') askToDiscard()
    else setIsConfirmingSignOut(true)
  }

  function handleSignOutAnswer(confirmed: boolean) {
    if (!isConfirmingSignOut) return
    setIsConfirmingSignOut(false)
    if (confirmed) signOut()
  }

  /** The dialog was opened by a blocked navigation or else by signing out. */
  function handleDiscardAnswer(discard: boolean) {
    if (!isAwaitingAnswer.current) return
    isAwaitingAnswer.current = false
    setIsAskingToDiscard(false)

    if (blocker.state === 'blocked') {
      if (discard) blocker.proceed()
      else blocker.reset()
    } else if (discard) {
      signOut()
    }
  }

  const context: LayoutData = {
    products,
    productListSearch,
    customers,
    customerListSearch,
    meetings,
    payments,
    formRef,
    avatarUrl,
  }

  return (
    <>
      <AppShell
        email={user.email}
        avatarUrl={avatarUrl}
        onChangePhoto={() => setIsPhotoDialogOpen(true)}
        isSigningOut={isSigningOut}
        onSignOut={requestSignOut}
        mainRef={mainRef}
        notifications={
          <NotificationsMenu
            // Closes the panel when the page changes.
            key={`notifications ${pathname}`}
            products={products}
            meetings={meetings}
            payments={payments}
          />
        }
      >
        <Outlet context={context} />
      </AppShell>

      <DiscardDialog open={isAskingToDiscard} onAnswer={handleDiscardAnswer} />

      <SignOutDialog open={isConfirmingSignOut} onAnswer={handleSignOutAnswer} />

      <ProfilePhotoDialog
        open={isPhotoDialogOpen}
        onClose={() => setIsPhotoDialogOpen(false)}
        userId={user.id}
        avatarPath={user.avatarPath}
        avatarUrl={avatarUrl}
      />
    </>
  )
}

export default AppLayout
