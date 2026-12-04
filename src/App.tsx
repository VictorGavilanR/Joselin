import { RouterProvider } from 'react-router/dom'
import Logo from './components/Logo.tsx'
import { Spinner } from './components/Spinner.tsx'
import { useSession } from './hooks/useSession.ts'
import { UserContext } from './lib/userContext.ts'
import LoginPage from './pages/LoginPage.tsx'
import { router } from './router.tsx'
import { avatarPathOf } from './services/avatar.ts'

function App() {
  const session = useSession()

  if (session === undefined) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-3 p-4">
        <Logo variant="emblem" className="size-20 text-4xl" />
        <p role="status" className="flex items-center gap-2 text-muted-foreground">
          <Spinner className="size-5 text-primary" />
          Cargando…
        </p>
      </main>
    )
  }

  // Signed out, the address stays, so signing in opens the page that was asked for.
  if (!session) return <LoginPage />

  const { user } = session
  // Saving a photo updates the session, so the new path arrives through here.
  const signedInUser = { id: user.id, email: user.email, avatarPath: avatarPathOf(user) }

  return (
    <UserContext value={signedInUser}>
      <RouterProvider router={router} />
    </UserContext>
  )
}

export default App
