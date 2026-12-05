import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft } from 'lucide-react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { errorProps } from '../components/errorProps.ts'
import Field from '../components/Field.tsx'
import PageHeader from '../components/PageHeader.tsx'
import RaffleStorageAlert from '../components/RaffleStorageAlert.tsx'
import { useRaffles } from '../hooks/useRaffles.ts'
import {
  MAX_PRIZE,
  MAX_RAFFLE_NAME,
  raffleSchema,
  type RaffleFormData,
  type RaffleFormValues,
} from '../lib/raffleSchema.ts'
import { createRaffle } from '../lib/raffleStorage.ts'
import { paths } from '../lib/routes.ts'

// Screen order, used to focus the first invalid field.
const FIELD_ORDER = ['name', 'prize'] as const

function focusFirstError(errors: FieldErrors<RaffleFormValues>) {
  const firstInvalid = FIELD_ORDER.find((field) => errors[field])
  if (firstInvalid) document.getElementById(`raffle-${firstInvalid}`)?.focus()
}

function NewRafflePage() {
  const navigate = useNavigate()
  const { error } = useRaffles()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RaffleFormValues, unknown, RaffleFormData>({
    resolver: zodResolver(raffleSchema),
    defaultValues: { name: '', prize: '' },
    reValidateMode: 'onChange',
    shouldFocusError: false,
  })

  function save(fields: RaffleFormData) {
    const raffle = createRaffle(fields)
    toast.success('Sorteo creado')
    // The form is done: going back from the raffle returns to the list.
    navigate(paths.raffle(raffle.id), { replace: true })
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Link
        to={paths.raffles}
        className={cn(buttonVariants({ variant: 'ghost' }), '-ml-3 self-start')}
      >
        <ArrowLeft aria-hidden="true" />
        Volver
      </Link>

      <PageHeader
        title="Nuevo sorteo"
        detail="Después podrás agregar a las personas que participan y girar la ruleta."
      />

      <RaffleStorageAlert error={error} />

      <Card className="@container">
        <CardContent>
          <form onSubmit={(event) => handleSubmit(save, focusFirstError)(event)} noValidate>
            <div className="flex flex-col gap-5">
              {/* The control carries `required`; this note explains the visual mark. */}
              <p aria-hidden="true" className="text-sm text-muted-foreground">
                <span className="text-destructive">*</span> Obligatorio
              </p>
              <Field id="raffle-name" label="Nombre del sorteo" required error={errors.name?.message}>
                <Input
                  id="raffle-name"
                  required
                  autoComplete="off"
                  maxLength={MAX_RAFFLE_NAME}
                  placeholder="Ej. Sorteo de Navidad"
                  {...register('name')}
                  {...errorProps('raffle-name', errors.name?.message)}
                />
              </Field>
              <Field id="raffle-prize" label="Premio" error={errors.prize?.message}>
                <Input
                  id="raffle-prize"
                  autoComplete="off"
                  maxLength={MAX_PRIZE}
                  placeholder="Ej. Set de cremas Ésika"
                  {...register('prize')}
                  {...errorProps('raffle-prize', errors.prize?.message)}
                />
              </Field>
              <Button type="submit" size="lg" className="@md:self-end">
                Crear sorteo
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default NewRafflePage
