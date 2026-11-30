import { zodResolver } from '@hookform/resolvers/zod'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  errorBoxClass,
  inputClass,
  primaryButtonClass,
} from '../components/classNames.ts'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import { loginSchema, type LoginValues } from '../lib/loginSchema.ts'
import { supabase } from '../lib/supabase.ts'

const CONNECTION_ERROR =
  'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'
const CREDENTIALS_ERROR = 'El correo o la contraseña no son correctos.'
const GENERIC_ERROR =
  'No se pudo iniciar sesión. Espera un momento e inténtalo de nuevo.'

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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    reValidateMode: 'onSubmit',
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Blocks a second submit that arrives before the disabled state is rendered.
  const isSubmitLocked = useRef(false)

  async function signIn(credentials: LoginValues) {
    if (isSubmitLocked.current) return
    isSubmitLocked.current = true
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      const { error } = await supabase.auth.signInWithPassword(credentials)
      if (error) setErrorMessage(getErrorMessage(error))
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      isSubmitLocked.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-4">
      <form
        onSubmit={(event) => handleSubmit(signIn)(event)}
        noValidate
        className="flex w-full max-w-sm flex-col gap-4"
      >
        <h1 className="text-center text-3xl font-semibold text-primary">Joselin</h1>

        <Field id="email" label="Correo" error={errors.email?.message}>
          <input
            id="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            disabled={isSubmitting}
            className={inputClass}
            {...register('email')}
            {...errorProps('email', errors.email?.message)}
          />
        </Field>

        <Field id="password" label="Contraseña" error={errors.password?.message}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            disabled={isSubmitting}
            className={inputClass}
            {...register('password')}
            {...errorProps('password', errors.password?.message)}
          />
        </Field>

        {errorMessage && (
          <p role="alert" className={errorBoxClass}>
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className={primaryButtonClass}
        >
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}

export default LoginPage
