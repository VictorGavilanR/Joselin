import { useState } from 'react'
import { cn } from '@/lib/utils'

interface AvatarProps {
  /** Link to the profile photo; `null` shows the logo's "J". */
  url: string | null
  /** Empty when the name is next to it. */
  alt?: string
  /** Sets the size, with `size-*`. */
  className: string
}

/** Round profile photo, or the logo's "J" when there is none or it fails to load. */
function Avatar({ url, alt = '', className }: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showsPhoto = url !== null && url !== failedUrl

  return (
    <span
      className={cn(
        // A size container, so the "J" scales with the avatar's `size-*`.
        '@container flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted',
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
        <span
          role={alt ? 'img' : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          className="font-heading text-[55cqi] leading-none font-semibold text-primary"
        >
          J
        </span>
      )}
    </span>
  )
}

export default Avatar
