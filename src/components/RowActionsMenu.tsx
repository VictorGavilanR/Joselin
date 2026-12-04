import { Ellipsis, type LucideIcon } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export interface RowMenuAction {
  label: string
  icon: LucideIcon
  onSelect: () => void
  disabled?: boolean
  isDestructive?: boolean
}

interface RowActionsMenuProps {
  /** The product or record the actions are for, read in the button's name. */
  itemName: string
  actions: RowMenuAction[]
  /** Explains why the actions are disabled. */
  isOffline?: boolean
}

/**
 * "Más acciones" of a `ProductTable` row: the less frequent actions, kept out
 * of sight. An action that opens a dialog waits for the menu to close, so the
 * dialog keeps the focus.
 */
function RowActionsMenu({ itemName, actions, isOffline = false }: RowActionsMenuProps) {
  const pendingAction = useRef<(() => void) | null>(null)

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) pendingAction.current = null
      }}
      onOpenChangeComplete={(open) => {
        const action = pendingAction.current
        if (open || !action) return
        pendingAction.current = null
        action()
      }}
    >
      <DropdownMenuTrigger
        aria-label={`Más acciones para «${itemName}»`}
        render={<Button variant="ghost" size="icon" className="text-primary hover:text-primary" />}
      >
        <Ellipsis aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48">
        {actions.map(({ label, icon: Icon, onSelect, disabled, isDestructive }) => (
          <DropdownMenuItem
            key={label}
            variant={isDestructive ? 'destructive' : 'default'}
            disabled={disabled}
            onClick={() => {
              pendingAction.current = onSelect
            }}
          >
            <Icon aria-hidden="true" />
            {label}
          </DropdownMenuItem>
        ))}
        {isOffline && (
          <p className="px-3 pt-1 pb-2 text-sm text-muted-foreground">Sin conexión</p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default RowActionsMenu
