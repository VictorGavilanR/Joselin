import { ImageIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { toAvatarJpeg } from '../lib/avatarImage.ts'
import { removeAvatar, saveAvatar } from '../services/avatar.ts'
import type { SaveResult } from '../services/saveResult.ts'
import Avatar from './Avatar.tsx'
import OfflineNotice from './OfflineNotice.tsx'
import { OFFLINE_ERROR, showUnconfirmedError } from './saveFeedback.ts'
import { Spinner } from './Spinner.tsx'

const READ_ERROR = 'No se pudo leer la imagen. Prueba con otra foto.'
const REJECTED_ERROR = 'No se pudo guardar la foto de perfil. Inténtalo de nuevo.'
const UNCONFIRMED_ERROR =
  'No pudimos confirmar que se guardó la foto de perfil. Revisa tu conexión antes de intentarlo de nuevo.'
const UNCONFIRMED_TOAST_ID = 'unconfirmed-avatar'

/** What "Guardar" would do. */
type Change =
  | { kind: 'none' }
  | { kind: 'photo'; photo: Blob; previewUrl: string }
  | { kind: 'logo' }

interface ProfilePhotoDialogProps {
  open: boolean
  onClose: () => void
  userId: string
  /** Current photo in Storage, `null` while the logo is used. */
  avatarPath: string | null
  /** Link to the current photo, when it could be made. */
  avatarUrl: string | null
}

/** Changes the profile photo, or goes back to the logo. */
function ProfilePhotoDialog({
  open,
  onClose,
  userId,
  avatarPath,
  avatarUrl,
}: ProfilePhotoDialogProps) {
  const isOnline = useOnlineStatus()
  const [change, setChange] = useState<Change>({ kind: 'none' })
  const [readError, setReadError] = useState<string | null>(null)
  const [isReading, setIsReading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  // Blocks a second click that arrives before the disabled state is rendered.
  const isLocked = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // The preview of a chosen photo lives until it is replaced or the dialog goes.
  const previewUrl = change.kind === 'photo' ? change.previewUrl : null
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const shownUrl =
    change.kind === 'photo' ? change.previewUrl : change.kind === 'logo' ? null : avatarUrl
  const hasPhoto = change.kind === 'photo' || (change.kind === 'none' && avatarPath !== null)
  const usesLogo = change.kind === 'none' && avatarPath === null

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Lets the same file be chosen again.
    event.target.value = ''
    if (!file) return

    setIsReading(true)
    setReadError(null)
    try {
      const photo = await toAvatarJpeg(file)
      setChange({ kind: 'photo', photo, previewUrl: URL.createObjectURL(photo) })
    } catch {
      setReadError(READ_ERROR)
    }
    setIsReading(false)
  }

  function chooseLogo() {
    setReadError(null)
    // Without a saved photo, the logo is what is already used.
    setChange(avatarPath ? { kind: 'logo' } : { kind: 'none' })
  }

  async function save() {
    if (isLocked.current || change.kind === 'none') return

    if (!navigator.onLine) {
      toast.error(OFFLINE_ERROR)
      return
    }

    isLocked.current = true
    setIsSaving(true)

    let result: SaveResult
    try {
      if (change.kind === 'photo') result = await saveAvatar(userId, change.photo, avatarPath)
      else result = avatarPath ? await removeAvatar(avatarPath) : 'saved'
    } catch {
      result = 'unconfirmed'
    }

    isLocked.current = false
    setIsSaving(false)

    if (result === 'saved') {
      toast.dismiss(UNCONFIRMED_TOAST_ID)
      toast.success(change.kind === 'photo' ? 'Foto de perfil guardada.' : 'Se volvió a usar el logo.')
      onClose()
    } else if (result === 'rejected') {
      toast.error(REJECTED_ERROR)
    } else {
      showUnconfirmedError(UNCONFIRMED_TOAST_ID, UNCONFIRMED_ERROR)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Stays open while saving.
        if (!nextOpen && !isLocked.current) onClose()
      }}
      onOpenChangeComplete={(isOpen) => {
        // Starts afresh next time, once nothing shows the choice anymore.
        if (isOpen) return
        setChange({ kind: 'none' })
        setReadError(null)
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader className="pr-10">
          <DialogTitle className="text-xl leading-tight font-semibold">Foto de perfil</DialogTitle>
          <DialogDescription className="text-base">
            Se muestra en el inicio y en la esquina de la pantalla.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3">
          <Avatar
            url={shownUrl}
            alt={shownUrl ? 'Foto de perfil' : 'Logo'}
            className="size-32 shadow-sm"
          />
          {usesLogo && <p className="text-muted-foreground">Ahora se usa el logo.</p>}
          {change.kind === 'logo' && (
            <p className="text-muted-foreground">Al guardar, se usará el logo.</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
          />
          <Button
            variant="outline"
            disabled={isSaving || isReading}
            onClick={() => inputRef.current?.click()}
          >
            {isReading ? <Spinner /> : <ImageIcon aria-hidden="true" />}
            {isReading
              ? 'Leyendo foto…'
              : change.kind === 'photo'
                ? 'Elegir otra foto'
                : 'Elegir foto'}
          </Button>
          {readError && (
            <p role="alert" className="text-center text-sm font-medium text-destructive">
              {readError}
            </p>
          )}
          {hasPhoto && (
            <Button variant="link" disabled={isSaving || isReading} onClick={chooseLogo}>
              Volver a usar el logo
            </Button>
          )}
        </div>

        <OfflineNotice />

        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={save}
            disabled={change.kind === 'none' || !isOnline || isSaving || isReading}
            focusableWhenDisabled={isSaving}
          >
            {isSaving && <Spinner />}
            {isSaving ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ProfilePhotoDialog
