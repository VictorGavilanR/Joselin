import { useState } from 'react'
import { supabase } from '../lib/supabase.ts'

function HomePage() {
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [hasError, setHasError] = useState(false)

  async function handleSignOut() {
    setHasError(false)
    setIsSigningOut(true)

    // Local scope clears this device's session even without a connection.
    const { error } = await supabase.auth.signOut({ scope: 'local' })

    if (error) setHasError(true)
    setIsSigningOut(false)
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-3xl font-semibold text-primary">Joselin</h1>
      <p>La aplicación está en preparación.</p>

      {hasError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          No se pudo cerrar la sesión. Inténtalo de nuevo.
        </p>
      )}

      <button
        type="button"
        onClick={handleSignOut}
        disabled={isSigningOut}
        className="h-12 rounded-lg border border-primary px-6 font-semibold text-primary disabled:opacity-60"
      >
        {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </button>
    </main>
  )
}

export default HomePage
