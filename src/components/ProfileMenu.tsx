import { LogOut, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

interface ProfileMenuProps {
  email: string | undefined
  isSigningOut: boolean
  onSignOut: () => void
}

function ProfileMenu({ email, isSigningOut, onSignOut }: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label="Perfil"
        render={<Button variant="ghost" size="icon" className="text-primary" />}
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-muted">
          <UserRound aria-hidden="true" className="size-5" />
        </span>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Perfil"
        className="w-72 max-w-[calc(100vw-1.5rem)] gap-3 p-4"
      >
        <p className="break-all font-medium">{email}</p>
        <Button
          variant="outline"
          disabled={isSigningOut}
          onClick={() => {
            setIsOpen(false)
            onSignOut()
          }}
        >
          <LogOut aria-hidden="true" />
          {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Button>
      </PopoverContent>
    </Popover>
  )
}

export default ProfileMenu
