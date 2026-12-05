import { ChevronRight, Plus, Ticket, Trash2 } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import EmptyList from '../components/EmptyList.tsx'
import PageHeader from '../components/PageHeader.tsx'
import RaffleStorageAlert from '../components/RaffleStorageAlert.tsx'
import { useRaffles } from '../hooks/useRaffles.ts'
import { participantsText } from '../lib/raffleSchema.ts'
import { deleteRaffle } from '../lib/raffleStorage.ts'
import { paths } from '../lib/routes.ts'
import type { Raffle } from '../types/raffle.ts'

const countText = (count: number) => (count === 1 ? '1 sorteo' : `${count} sorteos`)

/** The raffles stored on this device. */
function RaffleListPage() {
  const { raffles, error } = useRaffles()
  // Kept while the dialog closes, so its text does not change.
  const [target, setTarget] = useState<Raffle | null>(null)
  const [isAsking, setIsAsking] = useState(false)

  return (
    <>
      <PageHeader
        title="Lista de sorteos"
        detail={`${countText(raffles.length)} · guardados solo en este dispositivo`}
      >
        <Link to={paths.newRaffle} className={buttonVariants({ size: 'lg' })}>
          <Plus aria-hidden="true" />
          Nuevo sorteo
        </Link>
      </PageHeader>

      <RaffleStorageAlert error={error} />

      {raffles.length === 0 ? (
        <EmptyList icon={Ticket}>Todavía no hay sorteos. Crea el primero.</EmptyList>
      ) : (
        <Card className="gap-0 py-0">
          <ul className="divide-y divide-border">
            {raffles.map((raffle, index) => {
              const lastWinner = raffle.winners[0]
              return (
                <li
                  key={raffle.id}
                  style={{ '--stagger': Math.min(index, 6) } as CSSProperties}
                  className="stagger flex animate-in items-center gap-2 pr-2 duration-300 ease-out fill-mode-both fade-in-0"
                >
                  <Link
                    to={paths.raffle(raffle.id)}
                    className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-lg py-3 pl-4 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <Ticket aria-hidden="true" className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-semibold break-words">{raffle.name}</span>
                      {raffle.prize && (
                        <span className="text-sm break-words text-muted-foreground">
                          Premio: {raffle.prize}
                        </span>
                      )}
                      <span className="text-sm text-muted-foreground">
                        {participantsText(raffle.participants.length)}
                        {lastWinner && ` · Último ganador: ${lastWinner.name}`}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-muted-foreground"
                    />
                  </Link>
                  <Button
                    variant="ghost"
                    aria-label={`Eliminar ${raffle.name}`}
                    onClick={() => {
                      setTarget(raffle)
                      setIsAsking(true)
                    }}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="max-sm:sr-only">Eliminar</span>
                  </Button>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      <AlertDialog
        open={isAsking}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setIsAsking(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold">
              ¿Eliminar este sorteo?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base break-words">
              «{target?.name}», sus participantes y sus ganadores se borrarán de este
              dispositivo. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row-reverse sm:justify-start">
            <Button
              onClick={() => {
                if (target) deleteRaffle(target.id)
                setIsAsking(false)
              }}
              className="bg-destructive text-primary-foreground hover:bg-destructive/90"
            >
              Eliminar
            </Button>
            <Button variant="outline" autoFocus onClick={() => setIsAsking(false)}>
              Cancelar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export default RaffleListPage
