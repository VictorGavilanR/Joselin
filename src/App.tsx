import { useSession } from './hooks/useSession.ts'
import HomePage from './pages/HomePage.tsx'
import LoginPage from './pages/LoginPage.tsx'

function App() {
  const session = useSession()

  if (session === undefined) {
    return (
      <main className="flex min-h-svh items-center justify-center p-4">
        <p role="status">Cargando…</p>
      </main>
    )
  }

  return session ? <HomePage /> : <LoginPage />
}

export default App
