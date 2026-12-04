import type { LucideIcon } from 'lucide-react'
import { cloneElement } from 'react'
import { Link } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { Spinner } from './Spinner.tsx'

interface RowActionProps {
  /** Short text: shown on cards, and as a tooltip next to the table's icon. */
  label: string
  /** Full name for screen readers, with the product's name. */
  ariaLabel: string
  icon: LucideIcon
  /** Makes it a link to this address. */
  to?: string
  linkState?: unknown
  onClick?: () => void
  disabled?: boolean
  /** Shows a spinner instead of the icon. */
  isBusy?: boolean
  isDestructive?: boolean
  /** Shows the text in the table too, for the main action of a row. */
  alwaysShowLabel?: boolean
  className?: string
}

/**
 * Quiet action of a `ProductTable` row: icon and text on cards, icon only in
 * the table. It keeps the 44px touch size in both.
 */
function RowAction({
  label,
  ariaLabel,
  icon: Icon,
  to,
  linkState,
  onClick,
  disabled = false,
  isBusy = false,
  isDestructive = false,
  alwaysShowLabel = false,
  className: extraClassName,
}: RowActionProps) {
  const className = cn(
    alwaysShowLabel ? 'gap-1.5 px-3' : 'gap-1.5 px-1.5 @4xl:w-11 @4xl:px-0',
    isDestructive
      ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
      : 'text-primary hover:text-primary',
    extraClassName,
  )
  const content = (
    <>
      {isBusy ? <Spinner /> : <Icon aria-hidden="true" />}
      <span className={alwaysShowLabel ? undefined : '@4xl:sr-only'}>{label}</span>
    </>
  )

  const action = to ? (
    <Link
      to={to}
      state={linkState}
      aria-label={ariaLabel}
      className={cn(buttonVariants({ variant: 'ghost' }), className)}
    />
  ) : (
    <Button
      variant="ghost"
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      focusableWhenDisabled
      className={className}
    />
  )

  // A visible text needs no tooltip.
  if (alwaysShowLabel) return cloneElement(action, undefined, content)

  return (
    <Tooltip>
      <TooltipTrigger render={action}>{content}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export default RowAction
