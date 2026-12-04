import { Camera, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTheme } from '../hooks/useTheme.ts'
import type { ThemeChoice } from '../lib/theme.ts'
import Avatar from './Avatar.tsx'
import { Spinner } from './Spinner.tsx'

const THEME_OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Oscuro', Icon: Moon },
  { value: 'system', label: 'Automático', Icon: Monitor },
]

/** Where the menu sits: its trigger and the side its panel opens to. */
const PLACEMENTS = {
  /** The top bar: the photo, panel below. */
  topBar: { side: 'bottom', align: 'end' },
  /** The foot of the wide sidebar: a "Mi cuenta" card, panel above. */
  sidebar: { side: 'top', align: 'start' },
  /** The foot of the icon rail: the photo, panel to the right. */
  rail: { side: 'right', align: 'end' },
} as const

interface ProfileMenuProps {
  email: string | undefined
  avatarUrl: string | null
  isSigningOut: boolean
  onSignOut: () => void
  onChangePhoto: () => void
  placement?: keyof typeof PLACEMENTS
}

function ProfileMenu({
  email,
  avatarUrl,
  isSigningOut,
  onSignOut,
  onChangePhoto,
  placement = 'topBar',
}: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  // The dialogs it opens wait for the panel to close, so that they keep the
  // focus.
  const pendingAction = useRef<(() => void) | null>(null)
  const theme = useTheme()
  const themeLabelId = useId()
  const { side, align } = PLACEMENTS[placement]

  function closeThen(action: () => void) {
    pendingAction.current = action
    setIsOpen(false)
  }

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen) pendingAction.current = null
        setIsOpen(nextOpen)
      }}
      onOpenChangeComplete={(open) => {
        const action = pendingAction.current
        if (open || !action) return
        pendingAction.current = null
        action()
      }}
    >
      {placement === 'sidebar' ? (
        <PopoverTrigger className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted">
          <Avatar url={avatarUrl} className="size-10" />
          <span className="flex min-w-0 flex-col">
            <span className="font-semibold">Mi cuenta</span>
            <span className="text-sm text-muted-foreground">Foto y tema</span>
          </span>
        </PopoverTrigger>
      ) : (
        <PopoverTrigger
          aria-label="Perfil"
          render={<Button variant="ghost" size="icon" className="text-primary" />}
        >
          <Avatar url={avatarUrl} className="size-9" />
        </PopoverTrigger>
      )}

      <PopoverContent
        side={side}
        align={align}
        sideOffset={8}
        aria-label="Perfil"
        className="w-72 max-w-[calc(100vw-1.5rem)] gap-3 p-4"
      >
        <div className="flex items-center gap-3">
          <Avatar url={avatarUrl} className="size-14" />
          <p className="min-w-0 break-all font-medium">{email}</p>
        </div>
        <Button onClick={() => closeThen(onChangePhoto)}>
          <Camera aria-hidden="true" />
          Cambiar foto de perfil
        </Button>
        <div role="group" aria-labelledby={themeLabelId} className="flex flex-col gap-1.5">
          <p id={themeLabelId} className="text-sm font-medium text-muted-foreground">
            Tema
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {THEME_OPTIONS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme.choice === value}
                onClick={() => theme.setChoice(value)}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-1 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-secondary dark:aria-pressed:bg-accent"
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <Button
          variant="outline"
          disabled={isSigningOut}
          onClick={() => closeThen(onSignOut)}
        >
          {isSigningOut ? <Spinner /> : <LogOut aria-hidden="true" />}
          {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Button>
      </PopoverContent>
    </Popover>
  )
}

export default ProfileMenu
