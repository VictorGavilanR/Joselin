import {
  Archive,
  Boxes,
  ChevronDown,
  House,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { Link, matchPath, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { paths } from '../lib/routes.ts'
import Logo from './Logo.tsx'
import ProfileMenu from './ProfileMenu.tsx'
import QuickNav from './QuickNav.tsx'
import { Spinner } from './Spinner.tsx'

// Matches Tailwind's `md`, where the sidebar becomes persistent.
const DESKTOP_QUERY = '(min-width: 48rem)'

/** Pages listed under "Inventario", including the product form. */
const isInventoryPath = (path: string) => matchPath(`${paths.products}/*`, path) !== null

const navLinkClass =
  'flex h-12 items-center gap-3 rounded-lg px-3 font-semibold text-primary transition-colors hover:bg-muted aria-[current]:bg-primary aria-[current]:text-primary-foreground'

interface SidebarProps {
  isSigningOut: boolean
  /** Called when a link is followed, with its address. */
  onNavigate?: (to: string) => void
  onSignOut: () => void
}

function Sidebar({ isSigningOut, onNavigate, onSignOut }: SidebarProps) {
  const { pathname } = useLocation()
  const groupId = useId()
  const submenuId = useId()
  // Open on inventory pages; the user can open and close it meanwhile.
  const [isInventoryOpen, setIsInventoryOpen] = useState(() => isInventoryPath(pathname))
  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setIsInventoryOpen(isInventoryPath(pathname))
  }
  const current = (path: string) => (matchPath(path, pathname) ? 'page' : undefined)
  // A product being edited belongs to "Lista de productos".
  const productsCurrent =
    current(paths.products) ??
    (matchPath(paths.product(':id'), pathname) &&
    !current(paths.newProduct) &&
    !current(paths.inactiveProducts)
      ? 'true'
      : undefined)

  const link = (
    to: string,
    label: string,
    Icon: typeof House,
    ariaCurrent: 'page' | 'true' | undefined,
  ) => (
    <Link
      to={to}
      aria-current={ariaCurrent}
      onClick={() => onNavigate?.(to)}
      className={navLinkClass}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      {label}
    </Link>
  )

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4">
      <p className="flex shrink-0 justify-center">
        <Logo className="h-auto w-40" />
      </p>
      <nav aria-label="Principal" className="flex flex-1 flex-col gap-4">
        {link(paths.home, 'Inicio', House, current(paths.home))}
        <div className="flex flex-col">
          <button
            type="button"
            id={groupId}
            aria-expanded={isInventoryOpen}
            aria-controls={submenuId}
            onClick={() => setIsInventoryOpen((open) => !open)}
            className={cn(navLinkClass, 'w-full shrink-0 text-left')}
          >
            <Boxes aria-hidden="true" className="size-5 shrink-0" />
            Inventario
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'ml-auto size-5 shrink-0 transition-transform duration-200 ease-out',
                isInventoryOpen && 'rotate-180',
              )}
            />
          </button>
          {/*
            Opens and closes by animating the row height (0fr to 1fr). While
            closed it is `invisible`, which also takes its links out of the
            focus order and the accessibility tree; the visibility changes at
            the end of the closing transition, so the motion is seen.
          */}
          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out',
              isInventoryOpen
                ? 'visible grid-rows-[1fr] opacity-100'
                : 'invisible grid-rows-[0fr] opacity-0',
            )}
          >
            {/* The clip margin keeps the focus outlines of the links visible. */}
            <div className="flex min-h-0 flex-col overflow-clip [overflow-clip-margin:4px]">
              <ul
                id={submenuId}
                aria-labelledby={groupId}
                // A short indent: the longest label must fit on one line.
                className="mt-1 ml-3 flex flex-col gap-1 border-l pl-1"
              >
                <li>{link(paths.products, 'Lista de productos', Package, productsCurrent)}</li>
                <li>
                  {link(paths.newProduct, 'Añadir producto', PackagePlus, current(paths.newProduct))}
                </li>
                <li>
                  {link(
                    paths.inactiveProducts,
                    'Desactivados',
                    Archive,
                    current(paths.inactiveProducts),
                  )}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </nav>
      <Button variant="outline" onClick={onSignOut} disabled={isSigningOut} className="shrink-0">
        {isSigningOut ? <Spinner /> : <LogOut aria-hidden="true" />}
        {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </Button>
    </div>
  )
}

interface AppShellProps extends Omit<SidebarProps, 'onNavigate'> {
  email: string | undefined
  /** Link to the profile photo; `null` shows the logo. */
  avatarUrl: string | null
  onChangePhoto: () => void
  notifications: ReactNode
  mainRef: Ref<HTMLElement>
  children: ReactNode
}

/** Sidebar (a drawer on small screens), top bar and content area. */
function AppShell({
  email,
  avatarUrl,
  onChangePhoto,
  notifications,
  mainRef,
  children,
  isSigningOut,
  onSignOut,
}: AppShellProps) {
  const { pathname } = useLocation()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  // The persistent sidebar of wide screens can be hidden to gain room.
  const [isSidebarShown, setIsSidebarShown] = useState(true)
  const sidebarId = useId()
  // After following a link the focus belongs to the new page, not to the button.
  const isLeaving = useRef(false)
  // Signing out waits for the drawer to close, so that the dialog it may open
  // keeps the focus.
  const isSignOutPending = useRef(false)

  // An open drawer would keep blocking the page after widening the window.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const handleChange = () => {
      if (desktop.matches) setIsDrawerOpen(false)
    }

    desktop.addEventListener('change', handleChange)
    return () => desktop.removeEventListener('change', handleChange)
  }, [])

  // The browser's back button changes the page under an open drawer.
  const [drawerPath, setDrawerPath] = useState(pathname)
  if (drawerPath !== pathname) {
    setDrawerPath(pathname)
    setIsDrawerOpen(false)
  }

  return (
    <div className="flex min-h-svh">
      {/*
        Hiding it narrows it to nothing with a short transition; the inner box
        keeps its width, so the menu slides away instead of squeezing. While
        hidden it is `invisible`, out of the focus order.
      */}
      <aside
        id={sidebarId}
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 overflow-hidden bg-card transition-[width,visibility] duration-200 ease-out md:block',
          isSidebarShown ? 'visible w-64' : 'invisible w-0',
        )}
      >
        <div className="h-full w-64 border-r">
          <Sidebar isSigningOut={isSigningOut} onSignOut={onSignOut} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/*
          Small screens: a row where the search takes the free room. Wide ones:
          three columns, the outer two of equal width, so the search stays in
          the middle of the bar whatever the sides hold.
        */}
        <header className="sticky top-0 z-10 flex h-16 items-center gap-1 border-b bg-card px-2 sm:gap-2 sm:px-4 md:grid md:grid-cols-[1fr_minmax(0,28rem)_1fr] md:gap-4 md:px-8">
          <div className="flex shrink-0 items-center">
            <Sheet
              open={isDrawerOpen}
              onOpenChange={(nextOpen) => {
                if (nextOpen) isLeaving.current = false
                setIsDrawerOpen(nextOpen)
              }}
              onOpenChangeComplete={(open) => {
                if (open || !isSignOutPending.current) return
                isSignOutPending.current = false
                onSignOut()
              }}
            >
              <SheetTrigger
                aria-label="Abrir menú"
                render={<Button variant="ghost" size="icon" className="text-primary md:hidden" />}
              >
                <Menu aria-hidden="true" className="size-6" />
              </SheetTrigger>
              <SheetContent
                side="left"
                aria-label="Menú"
                showCloseButton={false}
                finalFocus={() => !isLeaving.current}
                className="gap-0 data-[side=left]:w-72 data-[side=left]:max-w-[85vw]"
              >
                <Sidebar
                  isSigningOut={isSigningOut}
                  onNavigate={(to) => {
                    isLeaving.current = to !== pathname
                    setIsDrawerOpen(false)
                  }}
                  onSignOut={() => {
                    isSignOutPending.current = true
                    setIsDrawerOpen(false)
                  }}
                />
                {/* Last in the markup, so the focus starts on the first option. */}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Cerrar menú"
                  onClick={() => setIsDrawerOpen(false)}
                  className="absolute top-3 right-2 text-primary"
                >
                  <X aria-hidden="true" className="size-6" />
                </Button>
              </SheetContent>
            </Sheet>

            <Button
              variant="ghost"
              size="icon"
              aria-label={isSidebarShown ? 'Esconder menú' : 'Mostrar menú'}
              aria-expanded={isSidebarShown}
              aria-controls={sidebarId}
              onClick={() => setIsSidebarShown((shown) => !shown)}
              className="hidden text-primary md:inline-flex"
            >
              {isSidebarShown ? (
                <PanelLeftClose aria-hidden="true" className="size-6" />
              ) : (
                <PanelLeftOpen aria-hidden="true" className="size-6" />
              )}
            </Button>
          </div>

          <div className="min-w-0 flex-1">
            <QuickNav />
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
            {notifications}

            <ProfileMenu
              // Closes the panel when the page changes.
              key={`profile ${pathname}`}
              email={email}
              avatarUrl={avatarUrl}
              isSigningOut={isSigningOut}
              onSignOut={onSignOut}
              onChangePhoto={onChangePhoto}
            />
          </div>
        </header>

        <main
          ref={mainRef}
          // Receives the focus when the view changes.
          tabIndex={-1}
          className="mx-auto flex w-full max-w-5xl flex-1 flex-col p-4 pb-10 focus:outline-none md:p-8"
        >
          {/* Keyed by the address, so each page enters with a short fade. */}
          <div
            key={pathname}
            className="flex flex-1 animate-in flex-col gap-5 duration-300 fade-in-0 slide-in-from-bottom-2 md:gap-6"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

export default AppShell
