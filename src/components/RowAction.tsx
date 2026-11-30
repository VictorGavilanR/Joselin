import type { LucideIcon } from 'lucide-react'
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
}: RowActionProps) {
  const className = cn(
    'gap-1.5 px-1.5 @4xl:w-11 @4xl:px-0',
    isDestructive
      ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
      : 'text-primary hover:text-primary',
  )
  const content = (
    <>
      {isBusy ? <Spinner /> : <Icon aria-hidden="true" />}
      <span className="@4xl:sr-only">{label}</span>
    </>
  )

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          to ? (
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
        }
      >
        {content}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export default RowAction
