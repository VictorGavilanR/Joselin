import { CircleAlert, CircleCheck } from 'lucide-react'
import { Toaster } from 'sonner'
import { useTheme } from '../hooks/useTheme.ts'

// Sonner ships unlayered styles, so the utilities need `!` to apply.
function AppToaster() {
  const { resolved } = useTheme()

  return (
    <Toaster
      theme={resolved}
      position="top-right"
      // Below the top bar, so a toast does not cover its buttons.
      offset={{ top: 72 }}
      mobileOffset={{ top: 72 }}
      containerAriaLabel="Avisos"
      icons={{
        success: <CircleCheck aria-hidden="true" className="size-5 text-success" />,
        error: <CircleAlert aria-hidden="true" className="size-5 text-destructive" />,
      }}
      toastOptions={{
        classNames: {
          toast: 'font-sans! text-base! rounded-xl! bg-card! text-foreground! shadow-lg!',
          success: 'border! border-success!',
          error: 'border! border-destructive! text-destructive!',
          actionButton: 'h-11! rounded-lg! bg-primary! px-4! text-base! text-primary-foreground!',
        },
      }}
    />
  )
}

export default AppToaster
