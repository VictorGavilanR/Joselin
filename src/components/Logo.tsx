import { cn } from '@/lib/utils'

// The brand is text until a new logo is made; the icons in `public/` draw the
// same "J" (see the joselin-logo-assets skill).
const variants = {
  /** The name. */
  full: 'font-heading font-semibold leading-none text-primary',
  /** Monogram, where the name would be too small to read. */
  emblem:
    'inline-flex shrink-0 items-center justify-center rounded-xl bg-primary font-heading font-semibold leading-none text-primary-foreground',
}

interface LogoProps {
  variant?: keyof typeof variants
  /** Sets the size: a text size, plus `size-*` for the emblem. */
  className: string
}

function Logo({ variant = 'full', className }: LogoProps) {
  if (variant === 'emblem') {
    return (
      <span role="img" aria-label="Joselin" className={cn(variants.emblem, className)}>
        <span aria-hidden>J</span>
      </span>
    )
  }
  return <span className={cn(variants.full, className)}>Joselin</span>
}

export default Logo
