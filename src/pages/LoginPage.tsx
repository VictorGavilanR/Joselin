import { zodResolver } from '@hookform/resolvers/zod'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { CircleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import Logo from '../components/Logo.tsx'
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
    <main className="flex min-h-svh flex-col lg:flex-row">
      <div className="flex items-center justify-center px-4 pt-8 pb-5 lg:flex-1 lg:bg-muted lg:py-8">
        <h1>
          <Logo className="h-auto w-56 lg:w-80" />
        </h1>
      </div>

      <div className="flex flex-col items-center px-4 pb-10 lg:flex-1 lg:justify-center lg:pt-10">
        <form
          onSubmit={(event) => handleSubmit(signIn)(event)}
          noValidate
          className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border bg-card p-6 shadow-lg"
        >
          <Field id="email" label="Correo" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              required
              disabled={isSubmitting}
              {...register('email')}
              {...errorProps('email', errors.email?.message)}
            />
          </Field>

          <Field id="password" label="Contraseña" error={errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={isSubmitting}
              {...register('password')}
              {...errorProps('password', errors.password?.message)}
            />
          </Field>

          {errorMessage && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </div>
    </main>
  )
}

export default LoginPage
