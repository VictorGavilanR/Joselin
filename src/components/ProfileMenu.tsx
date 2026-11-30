import { Camera, LogOut } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import Avatar from './Avatar.tsx'
import { Spinner } from './Spinner.tsx'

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
