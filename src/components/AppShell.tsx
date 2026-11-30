import { useEffect, useId, useRef, type ReactNode, type Ref } from 'react'
import { Link, matchPath, useLocation } from 'react-router'
import { paths } from '../lib/routes.ts'
import { iconButtonClass, inputClass, secondaryButtonClass } from './classNames.ts'
import Dropdown from './Dropdown.tsx'
import { CloseIcon, MenuIcon, ProfileIcon } from './icons.tsx'

// Matches Tailwind's `md`, where the sidebar becomes persistent.
const DESKTOP_QUERY = '(min-width: 48rem)'

const navLinkClass =
  'flex h-12 items-center rounded-lg px-3 font-semibold text-primary aria-[current]:bg-soft'

interface SidebarProps {
  isSigningOut: boolean
  /** Called when a link is followed. */
  onNavigate?: () => void
  onSignOut: () => void
}

function Sidebar({ isSigningOut, onNavigate, onSignOut }: SidebarProps) {
  const { pathname } = useLocation()
  const groupId = useId()
  const current = (path: string) => (matchPath(path, pathname) ? 'page' : undefined)
  // A product being edited belongs to "Productos".
  const productsCurrent =
    current(paths.products) ??
    (matchPath(paths.product(':id'), pathname) && !current(paths.newProduct)
      ? 'true'
      : undefined)

  const link = (to: string, label: string, ariaCurrent: 'page' | 'true' | undefined) => (
    <Link to={to} aria-current={ariaCurrent} onClick={onNavigate} className={navLinkClass}>
      {label}
    </Link>
  )

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <p className="text-3xl font-semibold text-primary">Joselin</p>
      <nav aria-label="Principal" className="flex flex-1 flex-col gap-2">
        {link(paths.home, 'Inicio', current(paths.home))}
        <div>
          <p id={groupId} className="px-3 py-2 text-sm font-medium">
            Inventario
          </p>
          <ul aria-labelledby={groupId} className="flex flex-col gap-1 pl-3">
            <li>{link(paths.products, 'Productos', productsCurrent)}</li>
            <li>{link(paths.newProduct, 'Añadir producto', current(paths.newProduct))}</li>
          </ul>
        </div>
      </nav>
      <button
        type="button"
        onClick={onSignOut}
        disabled={isSigningOut}
        className={`${secondaryButtonClass} shrink-0`}
      >
        {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </button>
    </div>
  )
}

interface AppShellProps extends Omit<SidebarProps, 'onNavigate'> {
  email: string | undefined
  /** `null` hides the search box. */
  search: { value: string; onChange: (value: string) => void } | null
  notifications: ReactNode
  mainRef: Ref<HTMLElement>
  children: ReactNode
}

/** Sidebar (a drawer on small screens), top bar and content area. */
function AppShell({
  email,
  search,
  notifications,
  mainRef,
  children,
  isSigningOut,
  onSignOut,
}: AppShellProps) {
  const { pathname } = useLocation()
  // A modal dialog traps the focus, closes with Escape and gives the focus back.
  const drawerRef = useRef<HTMLDialogElement>(null)
  const closeDrawer = () => drawerRef.current?.close()

  // An open drawer would keep blocking the page after widening the window.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const handleChange = () => {
      if (desktop.matches) drawerRef.current?.close()
    }

    desktop.addEventListener('change', handleChange)
    return () => desktop.removeEventListener('change', handleChange)
  }, [])

  // The browser's back button changes the page under an open drawer.
  useEffect(() => {
    drawerRef.current?.close()
  }, [pathname])

  return (
    <div className="flex min-h-svh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-secondary bg-white md:block">
        <Sidebar isSigningOut={isSigningOut} onSignOut={onSignOut} />
      </aside>

      <dialog
        ref={drawerRef}
        aria-label="Menú"
        // Only a click on the backdrop targets the dialog itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer()
        }}
        className="h-dvh max-h-none w-64 max-w-[80vw] bg-white text-foreground backdrop:bg-foreground/50"
      >
        <div className="relative h-full">
          <Sidebar
            isSigningOut={isSigningOut}
            onNavigate={closeDrawer}
            onSignOut={() => {
              closeDrawer()
              onSignOut()
            }}
          />
          {/* Last in the markup, so the focus starts on the first option. */}
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={closeDrawer}
            className={`${iconButtonClass} absolute top-3 right-2`}
          >
            <CloseIcon />
          </button>
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-secondary bg-white px-3 py-2">
          <button
            type="button"
            aria-label="Abrir menú"
            aria-haspopup="dialog"
            onClick={() => drawerRef.current?.showModal()}
            className={`${iconButtonClass} md:hidden`}
          >
            <MenuIcon />
          </button>

          <div className="min-w-0 flex-1">
            {search && (
              <input
                type="search"
                aria-label="Buscar producto por nombre"
                placeholder="Buscar"
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
                className={`${inputClass} max-w-md`}
              />
            )}
          </div>

          {notifications}

          <Dropdown
            key={`profile ${pathname}`}
            label="Perfil"
            title="Perfil"
            icon={<ProfileIcon />}
          >
            {(close) => (
              <>
                <p className="break-all">{email}</p>
                <button
                  type="button"
                  onClick={() => {
                    close()
                    onSignOut()
                  }}
                  disabled={isSigningOut}
                  className={secondaryButtonClass}
                >
                  {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
                </button>
              </>
            )}
          </Dropdown>
        </header>

        <main
          ref={mainRef}
          // Receives the focus when the view changes.
          tabIndex={-1}
          className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-4 focus:outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

export default AppShell
