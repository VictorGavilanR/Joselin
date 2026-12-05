import {
  Archive,
  Boxes,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  House,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  ReceiptText,
  ShoppingBag,
  Tags,
  Ticket,
  TicketPlus,
  UserPlus,
  Users,
  UserX,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { Link, matchPath, useLocation } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { paths } from "../lib/routes.ts";
import Logo from "./Logo.tsx";
import ProfileMenu from "./ProfileMenu.tsx";
import QuickNav from "./QuickNav.tsx";
import { Spinner } from "./Spinner.tsx";

// Matches Tailwind's `md`, where the sidebar becomes persistent.
const DESKTOP_QUERY = "(min-width: 48rem)";
// Remembers whether the wide sidebar is reduced to its icon rail.
const COLLAPSED_KEY = "joselin:sidebar-collapsed";

/** Storage can be blocked or missing: then the sidebar starts expanded. */
function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

function saveCollapsed(isCollapsed: boolean) {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(isCollapsed));
  } catch {
    // Not remembered: the choice still holds for this visit.
  }
}

/** Pages listed under "Inventario", including the product form. */
const isInventoryPath = (path: string) =>
  matchPath(`${paths.products}/*`, path) !== null;
/** Pages listed under "Clientes", including the customer form. */
const isCustomersPath = (path: string) =>
  matchPath(`${paths.customers}/*`, path) !== null;
/** Pages listed under "Recordatorios", including their forms. */
const isRemindersPath = (path: string) =>
  matchPath("/recordatorios/*", path) !== null;
/** Pages listed under "Ventas". */
const isSalesPath = (path: string) =>
  matchPath(`${paths.sales}/*`, path) !== null;
/** Pages listed under "Sorteos", including a raffle. */
const isRafflesPath = (path: string) =>
  matchPath(`${paths.raffles}/*`, path) !== null;

/**
 * A row of the menu: neutral text; the current page gets a soft coral wash and
 * its icon turns coral, so coral marks only where the user is.
 */
const navLinkClass =
  "group flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium text-foreground transition-colors hover:bg-muted aria-[current]:bg-primary-soft aria-[current]:font-semibold";

/** The icon of a menu row. */
const navIconClass =
  "size-5 shrink-0 text-muted-foreground group-aria-[current]:text-primary";

/** An icon of the rail: a 44px square. */
const railItemClass =
  "flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current]:bg-primary-soft aria-[current]:text-primary";

type Current = "page" | "true" | undefined;

interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  current: Current;
}

interface NavGroupData {
  label: string;
  Icon: LucideIcon;
  /** Whether the page belongs to the group. */
  isGroupPath: (path: string) => boolean;
  items: NavItem[];
}

/** The sidebar's entries, with the current page marked. */
function useNavItems() {
  const { pathname } = useLocation();
  const current = (path: string): Current =>
    matchPath(path, pathname) ? "page" : undefined;
  // A record being edited belongs to its list.
  const editingCurrent = (
    listPath: string,
    recordPath: string,
    otherPaths: string[],
  ): Current =>
    current(listPath) ??
    (matchPath(recordPath, pathname) &&
    !otherPaths.some((path) => current(path))
      ? "true"
      : undefined);

  const home: NavItem = {
    to: paths.home,
    label: "Inicio",
    Icon: House,
    current: current(paths.home),
  };
  const groups: NavGroupData[] = [
    {
      label: "Inventario",
      Icon: Boxes,
      isGroupPath: isInventoryPath,
      items: [
        {
          to: paths.products,
          label: "Lista de productos",
          Icon: Package,
          current: editingCurrent(paths.products, paths.product(":id"), [
            paths.newProduct,
            paths.inactiveProducts,
            paths.categories,
          ]),
        },
        {
          to: paths.newProduct,
          label: "Añadir producto",
          Icon: PackagePlus,
          current: current(paths.newProduct),
        },
        {
          to: paths.inactiveProducts,
          label: "Productos desactivados",
          Icon: Archive,
          current: current(paths.inactiveProducts),
        },
        {
          to: paths.categories,
          label: 'Categorías',
          Icon: Tags,
          current: current(paths.categories),
        },
      ],
    },
    {
      label: "Clientes",
      Icon: Users,
      isGroupPath: isCustomersPath,
      items: [
        {
          to: paths.customers,
          label: "Lista de clientes",
          Icon: Users,
          current: editingCurrent(paths.customers, paths.customer(":id"), [
            paths.newCustomer,
            paths.inactiveCustomers,
          ]),
        },
        {
          to: paths.newCustomer,
          label: "Añadir cliente",
          Icon: UserPlus,
          current: current(paths.newCustomer),
        },
        {
          to: paths.inactiveCustomers,
          label: "Clientes desactivados",
          Icon: UserX,
          current: current(paths.inactiveCustomers),
        },
      ],
    },
    {
      label: "Ventas",
      Icon: Receipt,
      isGroupPath: isSalesPath,
      items: [
        {
          to: paths.sales,
          label: "Lista de ventas",
          Icon: Receipt,
          current: current(paths.sales),
        },
        {
          to: paths.newSale,
          label: "Nueva venta",
          Icon: ShoppingBag,
          current: current(paths.newSale),
        },
      ],
    },
    {
      label: "Recordatorios",
      Icon: CalendarClock,
      isGroupPath: isRemindersPath,
      items: [
        {
          to: paths.meetings,
          label: "Reuniones",
          Icon: CalendarDays,
          current: editingCurrent(paths.meetings, paths.meeting(":id"), [
            paths.newMeeting,
          ]),
        },
        {
          to: paths.newMeeting,
          label: "Nueva reunión",
          Icon: CalendarPlus,
          current: current(paths.newMeeting),
        },
        {
          to: paths.payments,
          label: "Pagos",
          Icon: Wallet,
          current: editingCurrent(paths.payments, paths.payment(":id"), [
            paths.newPayment,
          ]),
        },
        {
          to: paths.newPayment,
          label: "Nuevo pago",
          Icon: ReceiptText,
          current: current(paths.newPayment),
        },
      ],
    },
    {
      label: "Sorteos",
      Icon: Ticket,
      isGroupPath: isRafflesPath,
      items: [
        {
          to: paths.raffles,
          label: "Lista de sorteos",
          Icon: Ticket,
          current: editingCurrent(paths.raffles, paths.raffle(":id"), [
            paths.newRaffle,
          ]),
        },
        {
          to: paths.newRaffle,
          label: "Nuevo sorteo",
          Icon: TicketPlus,
          current: current(paths.newRaffle),
        },
      ],
    },
  ];
  return { home, groups };
}

interface NavLinkProps {
  item: NavItem;
  /** A submenu row: smaller text and no icon. */
  isSubItem?: boolean;
  /** Called when the link is followed, with its address. */
  onNavigate?: (to: string) => void;
}

function NavLink({
  item: { to, label, Icon, current },
  isSubItem,
  onNavigate,
}: NavLinkProps) {
  return (
    <Link
      to={to}
      aria-current={current}
      onClick={() => onNavigate?.(to)}
      className={cn(navLinkClass, isSubItem && "text-sm")}
    >
      {!isSubItem && <Icon aria-hidden="true" className={navIconClass} />}
      {label}
    </Link>
  );
}

/** The group holding the page, which is the one open when it is shown. */
const groupOf = (groups: NavGroupData[], path: string) =>
  groups.find(({ isGroupPath }) => isGroupPath(path))?.label ?? null;

interface NavGroupProps {
  group: NavGroupData;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate?: (to: string) => void;
}

/** Collapsible item of the sidebar with a submenu. */
function NavGroup({
  group: { label, Icon, items },
  isOpen,
  onToggle,
  onNavigate,
}: NavGroupProps) {
  const groupId = useId();
  const submenuId = useId();

  return (
    <div className="flex flex-col">
      <button
        type="button"
        id={groupId}
        aria-expanded={isOpen}
        aria-controls={submenuId}
        onClick={onToggle}
        className={cn(
          navLinkClass,
          "w-full shrink-0 text-left",
          isOpen && "font-semibold",
        )}
      >
        <Icon
          aria-hidden="true"
          className={cn(navIconClass, isOpen && "text-primary")}
        />
        {label}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "ml-auto size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out",
            isOpen && "rotate-180",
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
          "grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out",
          isOpen
            ? "visible grid-rows-[1fr] opacity-100"
            : "invisible grid-rows-[0fr] opacity-0",
        )}
      >
        {/* The clip margin keeps the focus outlines of the links visible. */}
        <div className="flex min-h-0 flex-col overflow-clip [overflow-clip-margin:4px]">
          <ul
            id={submenuId}
            aria-labelledby={groupId}
            // The guide line runs under the group's icon.
            className="mt-0.5 mb-1 ml-5.5 flex flex-col gap-0.5 border-l pl-2"
          >
            {items.map((item) => (
              <li key={item.to}>
                <NavLink item={item} isSubItem onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

interface SidebarProps {
  isSigningOut: boolean;
  /** Called when a link is followed, with its address. */
  onNavigate?: (to: string) => void;
  onSignOut: () => void;
  /** The profile menu shown at the foot; without it the foot is a sign-out row. */
  account?: ReactNode;
}

/** Icon-only sign-out button, named by its label and a tooltip. */
function SignOutIconButton({
  isSigningOut,
  onSignOut,
  side,
}: Pick<SidebarProps, "isSigningOut" | "onSignOut"> & {
  side: "top" | "right";
}) {
  const label = isSigningOut ? "Cerrando sesión…" : "Cerrar sesión";

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={onSignOut}
            disabled={isSigningOut}
            focusableWhenDisabled
            className="shrink-0 text-muted-foreground hover:text-foreground"
          />
        }
      >
        {isSigningOut ? <Spinner /> : <LogOut aria-hidden="true" />}
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}

function Sidebar({
  isSigningOut,
  onNavigate,
  onSignOut,
  account,
}: SidebarProps) {
  const { pathname } = useLocation();
  const { home, groups } = useNavItems();
  // One group open at a time, so the menu never needs to scroll as groups are
  // added. It starts on the page's group and follows the page when it changes.
  const [openGroup, setOpenGroup] = useState(() => groupOf(groups, pathname));
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpenGroup(groupOf(groups, pathname));
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <p className="flex shrink-0 items-center gap-2.5 px-1">
        {/* The name follows: the monogram would only repeat it. */}
        <span aria-hidden="true" className="contents">
          <Logo variant="emblem" className="size-9 text-lg" />
        </span>
        <Logo className="text-xl" />
      </p>
      <Link
        to={paths.newSale}
        onClick={() => onNavigate?.(paths.newSale)}
        className={cn(buttonVariants(), "shrink-0")}
      >
        <Plus aria-hidden="true" />
        Nueva venta
      </Link>
      <nav aria-label="Principal" className="flex flex-1 flex-col gap-0.5">
        <NavLink item={home} onNavigate={onNavigate} />
        {groups.map((group) => (
          <NavGroup
            key={group.label}
            group={group}
            isOpen={openGroup === group.label}
            onToggle={() =>
              setOpenGroup((open) =>
                open === group.label ? null : group.label,
              )
            }
            onNavigate={onNavigate}
          />
        ))}
      </nav>
      {account ? (
        <div className="flex shrink-0 items-center gap-1 border-t pt-3">
          {account}
          <SignOutIconButton
            isSigningOut={isSigningOut}
            onSignOut={onSignOut}
            side="top"
          />
        </div>
      ) : (
        <div className="shrink-0 border-t pt-3">
          <Button
            variant="ghost"
            onClick={onSignOut}
            disabled={isSigningOut}
            className="w-full justify-start gap-3 px-3 text-muted-foreground hover:text-foreground"
          >
            {isSigningOut ? <Spinner /> : <LogOut aria-hidden="true" />}
            {isSigningOut ? "Cerrando sesión…" : "Cerrar sesión"}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Group of the icon rail: its icon opens a small menu with the group's links. */
function RailGroup({
  group: { label, Icon, isGroupPath, items },
}: {
  group: NavGroupData;
}) {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  // After following a link the focus belongs to the new page, not to the icon.
  const isLeaving = useRef(false);

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen) isLeaving.current = false;
        setIsOpen(nextOpen);
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              aria-label={label}
              // Marks the group of the current page.
              aria-current={isGroupPath(pathname) ? "true" : undefined}
              className={railItemClass}
            />
          }
        >
          <Icon aria-hidden="true" className="size-5" />
        </TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={12}
        aria-label={label}
        finalFocus={() => !isLeaving.current}
        className="w-60 gap-1 p-2"
      >
        <p
          aria-hidden="true"
          className="px-3 py-1 text-sm font-semibold text-muted-foreground"
        >
          {label}
        </p>
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                item={item}
                onNavigate={(to) => {
                  isLeaving.current = to !== pathname;
                  setIsOpen(false);
                }}
              />
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** Collapsed sidebar of wide screens: icons only, each named by a tooltip. */
function SidebarRail({
  isSigningOut,
  onSignOut,
  account,
}: Omit<SidebarProps, "onNavigate">) {
  const { home, groups } = useNavItems();

  return (
    <div className="flex h-full flex-col items-center gap-5 overflow-y-auto px-2 py-4">
      <p className="flex shrink-0 justify-center">
        <Logo variant="emblem" className="size-10 text-xl" />
      </p>
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              to={paths.newSale}
              aria-label="Nueva venta"
              className={cn(buttonVariants({ size: "icon" }), "shrink-0")}
            />
          }
        >
          <Plus aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent side="right">Nueva venta</TooltipContent>
      </Tooltip>
      <nav
        aria-label="Principal"
        className="flex flex-1 flex-col items-center gap-1"
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to={home.to}
                aria-label={home.label}
                aria-current={home.current}
                className={railItemClass}
              />
            }
          >
            <home.Icon aria-hidden="true" className="size-5" />
          </TooltipTrigger>
          <TooltipContent side="right">{home.label}</TooltipContent>
        </Tooltip>
        {groups.map((group) => (
          <RailGroup key={group.label} group={group} />
        ))}
      </nav>
      <div className="flex shrink-0 flex-col items-center gap-1 border-t pt-3">
        {account}
        <SignOutIconButton
          isSigningOut={isSigningOut}
          onSignOut={onSignOut}
          side="right"
        />
      </div>
    </div>
  );
}

interface AppShellProps extends Omit<SidebarProps, "onNavigate" | "account"> {
  email: string | undefined;
  /** Link to the profile photo; `null` shows the logo. */
  avatarUrl: string | null;
  onChangePhoto: () => void;
  notifications: ReactNode;
  mainRef: Ref<HTMLElement>;
  children: ReactNode;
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
  const { pathname } = useLocation();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  // The persistent sidebar of wide screens can shrink to an icon rail to gain
  // room; the choice is remembered across visits.
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed);
  const sidebarId = useId();
  // After following a link the focus belongs to the new page, not to the button.
  const isLeaving = useRef(false);
  // Signing out waits for the drawer to close, so that the dialog it may open
  // keeps the focus.
  const isSignOutPending = useRef(false);
  // Each profile menu is keyed by the address, so its panel closes when the
  // page changes.
  const profile = { email, avatarUrl, isSigningOut, onSignOut, onChangePhoto };

  // An open drawer would keep blocking the page after widening the window.
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const handleChange = () => {
      if (desktop.matches) setIsDrawerOpen(false);
    };

    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);

  // The browser's back button changes the page under an open drawer.
  const [drawerPath, setDrawerPath] = useState(pathname);
  if (drawerPath !== pathname) {
    setDrawerPath(pathname);
    setIsDrawerOpen(false);
  }

  const toggleLabel = isCollapsed ? "Expandir menú" : "Contraer menú";

  return (
    <div className="flex min-h-svh">
      {/*
        The width changes with a short transition. The content switches at
        once: the rail sits at the left edge while the box narrows, and the full menu
        keeps its width while the box grows, so it slides into view instead
        of squeezing.
      */}
      <aside
        id={sidebarId}
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r bg-card transition-[width] duration-200 ease-out md:block",
          isCollapsed ? "w-18" : "w-64",
        )}
      >
        {isCollapsed ? (
          <div className="h-full w-18">
            <SidebarRail
              isSigningOut={isSigningOut}
              onSignOut={onSignOut}
              account={
                <ProfileMenu
                  key={`profile ${pathname}`}
                  placement="rail"
                  {...profile}
                />
              }
            />
          </div>
        ) : (
          <div className="h-full w-64">
            <Sidebar
              isSigningOut={isSigningOut}
              onSignOut={onSignOut}
              account={
                <ProfileMenu
                  key={`profile ${pathname}`}
                  placement="sidebar"
                  {...profile}
                />
              }
            />
          </div>
        )}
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
                if (nextOpen) isLeaving.current = false;
                setIsDrawerOpen(nextOpen);
              }}
              onOpenChangeComplete={(open) => {
                if (open || !isSignOutPending.current) return;
                isSignOutPending.current = false;
                onSignOut();
              }}
            >
              <SheetTrigger
                aria-label="Abrir menú"
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-primary md:hidden"
                  />
                }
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
                    isLeaving.current = to !== pathname;
                    setIsDrawerOpen(false);
                  }}
                  onSignOut={() => {
                    isSignOutPending.current = true;
                    setIsDrawerOpen(false);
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

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={toggleLabel}
                    aria-expanded={!isCollapsed}
                    aria-controls={sidebarId}
                    onClick={() => {
                      const next = !isCollapsed;
                      setIsCollapsed(next);
                      saveCollapsed(next);
                    }}
                    className="hidden text-primary md:inline-flex"
                  />
                }
              >
                {isCollapsed ? (
                  <PanelLeftOpen aria-hidden="true" className="size-6" />
                ) : (
                  <PanelLeftClose aria-hidden="true" className="size-6" />
                )}
              </TooltipTrigger>
              <TooltipContent side="bottom">{toggleLabel}</TooltipContent>
            </Tooltip>
          </div>

          <div className="min-w-0 flex-1">
            <QuickNav />
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
            {notifications}

            {/* Wide screens have it at the foot of the sidebar. */}
            <div className="md:hidden">
              <ProfileMenu key={`profile ${pathname}`} {...profile} />
            </div>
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
  );
}

export default AppShell;
