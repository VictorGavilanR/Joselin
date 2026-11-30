import { Toaster } from 'sonner'

// Sonner ships unlayered styles, so the color utilities need `!` to apply.
function AppToaster() {
  return (
    <Toaster
      position="top-right"
      containerAriaLabel="Notificaciones"
      toastOptions={{
        classNames: {
          toast: 'text-base! bg-white! text-foreground!',
          success: 'border-2! border-success!',
          error: 'border-2! border-red-800! bg-red-50! text-red-800!',
          actionButton: 'h-11! bg-primary! px-4! text-white!',
        },
      }}
    />
  )
}

export default AppToaster
