import { useState } from 'react'
import { cn } from '@/lib/utils'
import emblem from '../assets/emblem.webp'

interface AvatarProps {
  /** Link to the profile photo; `null` shows the logo's emblem. */
  url: string | null
  /** Empty when the name is next to it. */
  alt?: string
  /** Sets the size, with `size-*`. */
  className: string
}

/** Round profile photo, or the emblem when there is none or it fails to load. */
function Avatar({ url, alt = '', className }: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showsPhoto = url !== null && url !== failedUrl

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-brand-surface',
        className,
      )}
    >
      {showsPhoto ? (
        <img
          src={url}
          alt={alt}
          onError={() => setFailedUrl(url)}
          className="size-full object-cover"
        />
      ) : (
        <img
          src={emblem}
          width={138}
          height={144}
          alt={alt}
          className="h-3/5 w-auto object-contain"
        />
      )}
    </span>
  )
}

export default Avatar
