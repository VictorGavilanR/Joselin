import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { useState, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase.ts'

const CONNECTION_ERROR =
  'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'
const CREDENTIALS_ERROR = 'El correo o la contraseña no son correctos.'
const GENERIC_ERROR =
  'No se pudo iniciar sesión. Espera un momento e inténtalo de nuevo.'

const inputClass =
  'h-12 w-full rounded-lg border border-secondary bg-white px-3 text-base disabled:bg-soft'

function getErrorMessage(error: unknown) {
  // Covers network failures and server-side outages.
  if (isAuthRetryableFetchError(error)) return CONNECTION_ERROR

  const isWrongCredentials =
    error instanceof Error &&
    'code' in error &&
    error.code === 'invalid_credentials'

  return isWrongCredentials ? CREDENTIALS_ERROR : GENERIC_ERROR
}

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) setErrorMessage(getErrorMessage(error))
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-center text-3xl font-semibold text-primary">Joselin</h1>

        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="font-medium">
            Correo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            disabled={isSubmitting}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="font-medium">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={isSubmitting}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </div>

        {errorMessage && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-12 rounded-lg bg-primary font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}

export default LoginPage
