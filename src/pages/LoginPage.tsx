import { zodResolver } from '@hookform/resolvers/zod'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import {
  Bell,
  CalendarClock,
  CircleAlert,
  Eye,
  EyeOff,
  LockKeyhole,
  Package,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import Logo from '../components/Logo.tsx'
import { Spinner } from '../components/Spinner.tsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'
import { loginSchema, type LoginValues } from '../lib/loginSchema.ts'
import { supabase } from '../lib/supabase.ts'

const CONNECTION_ERROR =
  'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'
const CREDENTIALS_ERROR = 'El correo o la contraseña no son correctos.'
const GENERIC_ERROR =
  'No se pudo iniciar sesión. Espera un momento e inténtalo de nuevo.'

// Shown beside the form on wide screens only.
const FEATURES = [
  {
    icon: Package,
    title: 'Inventario',
    description: 'Tus productos, lotes y cantidades en un solo lugar.',
  },
  {
    icon: CalendarClock,
    title: 'Vencimientos',
    description: 'Ve qué vence pronto, antes de que sea tarde.',
  },
  {
    icon: Bell,
    title: 'Avisos',
    description: 'Te avisa de lo vencido y de lo que se quedó sin stock.',
  },
]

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
  useDocumentTitle('Iniciar sesión')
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
  const [showPassword, setShowPassword] = useState(false)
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
    <main className="relative flex min-h-svh flex-col overflow-hidden lg:flex-row">
      {/* Soft arc behind the logo on small screens. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 left-1/2 h-[32rem] w-[40rem] -translate-x-1/2 rounded-[50%] bg-muted lg:hidden"
      />

      <div className="relative flex flex-col items-center px-6 pt-12 lg:flex-1 lg:justify-center lg:gap-9 lg:bg-muted lg:p-16">
        <div className="flex flex-col items-center gap-5">
          <h1>
            <Logo className="h-auto w-48 lg:w-64" />
          </h1>
          <p className="hidden max-w-90 text-center font-heading text-[1.375rem] leading-snug text-primary italic lg:block">
            Tu inventario y tu negocio, en orden y a mano.
          </p>
        </div>

        <ul className="hidden w-full max-w-100 flex-col gap-3 lg:flex">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-3.5 rounded-2xl border bg-card p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{title}</span>
                <span className="text-sm text-muted-foreground">{description}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex flex-1 flex-col items-center px-6 pt-6 pb-8 lg:justify-center lg:p-16">
        <div className="flex w-full max-w-sm flex-col gap-6 lg:max-w-100 lg:gap-8">
          <div className="flex flex-col gap-1.5 text-center lg:gap-2 lg:text-left">
            <h2 className="font-heading text-3xl font-semibold tracking-tight lg:text-4xl">
              Hola de nuevo
            </h2>
            <p className="text-muted-foreground lg:text-lg">Entra para gestionar tu negocio.</p>
          </div>

          <form
            onSubmit={(event) => handleSubmit(signIn)(event)}
            noValidate
            className="flex flex-col gap-5 rounded-3xl border bg-card p-6 shadow-[0_12px_32px_-12px_rgb(109_59_99/0.18)] dark:shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)] lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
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
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                  className="pr-14"
                  {...register('password')}
                  {...errorProps('password', errors.password?.message)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  disabled={isSubmitting}
                  onClick={() => setShowPassword((shown) => !shown)}
                  className="absolute top-0.5 right-0.5 text-muted-foreground"
                >
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </Button>
              </div>
            </Field>

            {errorMessage && (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" size="lg" disabled={isSubmitting} className="mt-1">
              {isSubmitting && <Spinner />}
              {isSubmitting ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>

          <p className="text-center text-sm text-balance text-muted-foreground lg:text-left">
            <LockKeyhole className="mr-1.5 inline size-4 align-[-3px]" aria-hidden="true" />
            Tu sesión queda guardada en este dispositivo.
          </p>
        </div>
      </div>
    </main>
  )
}

export default LoginPage
