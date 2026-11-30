import { RouterProvider } from 'react-router/dom'
import Logo from './components/Logo.tsx'
import { useSession } from './hooks/useSession.ts'
import { EmailContext } from './lib/emailContext.ts'
import LoginPage from './pages/LoginPage.tsx'
import { router } from './router.tsx'

function App() {
  const session = useSession()

  if (session === undefined) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-3 p-4">
        <Logo variant="emblem" className="h-20 w-auto" />
        <p role="status" className="animate-pulse text-muted-foreground">
          Cargando…
        </p>
      </main>
    )
  }

  // Signed out, the address stays, so signing in opens the page that was asked for.
  if (!session) return <LoginPage />

  return (
    <EmailContext value={session.user.email}>
      <RouterProvider router={router} />
    </EmailContext>
  )
}

export default App
