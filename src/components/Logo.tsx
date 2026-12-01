import { cn } from '@/lib/utils'
import emblem from '../assets/emblem.webp'
import logo from '../assets/logo.webp'

// Generated from `src/logo.png`, which is not part of the bundle.
const variants = {
  /** Emblem and name. */
  full: { src: logo, width: 640, height: 507, backing: 'dark:rounded-2xl dark:p-3' },
  /** Emblem alone, where the name would be too small to read. */
  emblem: { src: emblem, width: 138, height: 144, backing: 'dark:rounded-xl dark:p-1' },
}

interface LogoProps {
  variant?: keyof typeof variants
  /** Sets the size: give it a width or a height. */
  className: string
}

function Logo({ variant = 'full', className }: LogoProps) {
  const { backing, ...image } = variants[variant]
  // On dark, the plum strokes need the light backing to be seen.
  return (
    <img
      {...image}
      alt="Joselin"
      className={cn('object-contain dark:bg-brand-surface', backing, className)}
    />
  )
}

export default Logo
