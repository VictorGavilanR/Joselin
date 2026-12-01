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

interface ProfileMenuProps {
  email: string | undefined
  avatarUrl: string | null
  isSigningOut: boolean
  onSignOut: () => void
  onChangePhoto: () => void
}

function ProfileMenu({
  email,
  avatarUrl,
  isSigningOut,
  onSignOut,
  onChangePhoto,
}: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  // The photo dialog waits for the panel to close, so that it keeps the focus.
  const isPhotoPending = useRef(false)
  const theme = useTheme()
  const themeLabelId = useId()

  return (
    <Popover
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (nextOpen) isPhotoPending.current = false
        setIsOpen(nextOpen)
      }}
      onOpenChangeComplete={(open) => {
        if (open || !isPhotoPending.current) return
        isPhotoPending.current = false
        onChangePhoto()
      }}
    >
      <PopoverTrigger
        aria-label="Perfil"
        render={<Button variant="ghost" size="icon" className="text-primary" />}
      >
        <Avatar url={avatarUrl} className="size-9" />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Perfil"
        className="w-72 max-w-[calc(100vw-1.5rem)] gap-3 p-4"
      >
        <div className="flex items-center gap-3">
          <Avatar url={avatarUrl} className="size-14" />
          <p className="min-w-0 break-all font-medium">{email}</p>
        </div>
        <Button
          onClick={() => {
            isPhotoPending.current = true
            setIsOpen(false)
          }}
        >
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
          onClick={() => {
            setIsOpen(false)
            onSignOut()
          }}
        >
          {isSigningOut ? <Spinner /> : <LogOut aria-hidden="true" />}
          {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Button>
      </PopoverContent>
    </Popover>
  )
}

export default ProfileMenu
