import { ArrowLeft, Gift, RotateCw, Trophy } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import NotFoundState from '../components/NotFoundState.tsx'
import PageHeader from '../components/PageHeader.tsx'
import RaffleParticipants from '../components/RaffleParticipants.tsx'
import RaffleStorageAlert from '../components/RaffleStorageAlert.tsx'
import RaffleWheel from '../components/RaffleWheel.tsx'
import RaffleWinnerDialog from '../components/RaffleWinnerDialog.tsx'
import { useRaffles } from '../hooks/useRaffles.ts'
import { formatDateTime } from '../lib/date.ts'
import { randomIndex } from '../lib/random.ts'
import { newId, toParticipants, updateRaffle } from '../lib/raffleStorage.ts'
import { paths } from '../lib/routes.ts'
import { cn } from '@/lib/utils'
import { landingRotation } from '../lib/wheel.ts'
import type { Participant, Raffle } from '../types/raffle.ts'

const SPIN_MS = 5000

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Spin {
  /** The entries on the wheel while it turns, so the landing stays right. */
  participants: Participant[]
  winner: Participant
}

function RaffleView({ raffle }: { raffle: Raffle }) {
  const [rotation, setRotation] = useState(0)
  const [spin, setSpin] = useState<Spin | null>(null)
  // The last winner; kept while the dialog closes.
  const [winner, setWinner] = useState<Participant | null>(null)
  const [isResultOpen, setIsResultOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const frame = useRef(0)
  // Blocks a second spin that arrives before the disabled state is rendered.
  const isSpinning = useRef(false)
  const spinButtonRef = useRef<HTMLButtonElement>(null)
  const winnersHeadingId = useId()

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function finish(chosen: Participant) {
    isSpinning.current = false
    setSpin(null)
    updateRaffle(raffle.id, (current) => ({
      ...current,
      winners: [
        { id: newId(), name: chosen.name, wonAt: new Date().toISOString() },
        ...current.winners,
      ],
    }))
    setWinner(chosen)
    setIsResultOpen(true)
    setAnnouncement(`Ganó ${chosen.name}`)
  }

  function startSpin(participants: Participant[]) {
    if (isSpinning.current || participants.length < 2) return
    isSpinning.current = true

    // The winner is drawn first; the animation only lands on it.
    const index = randomIndex(participants.length)
    const chosen = participants[index]
    const from = rotation
    const to = landingRotation(from, index, participants.length)
    setSpin({ participants, winner: chosen })
    setAnnouncement('Girando la ruleta…')

    if (prefersReducedMotion()) {
      setRotation(to)
      finish(chosen)
      return
    }

    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / SPIN_MS, 1)
      // Ease-out: fast at first, slowing down until it stops.
      const eased = 1 - (1 - progress) ** 3
      setRotation(from + (to - from) * eased)
      if (progress < 1) frame.current = requestAnimationFrame(tick)
      else finish(chosen)
    }
    frame.current = requestAnimationFrame(tick)
  }

  function removeParticipant(id: string) {
    updateRaffle(raffle.id, (current) => ({
      ...current,
      participants: current.participants.filter((participant) => participant.id !== id),
    }))
  }

  const remainingAfterWinner = winner
    ? raffle.participants.filter((participant) => participant.id !== winner.id)
    : []
  const canRemoveAndSpin =
    winner !== null &&
    remainingAfterWinner.length >= 2 &&
    remainingAfterWinner.length < raffle.participants.length

  const isBusy = spin !== null
  const wheelParticipants = spin?.participants ?? raffle.participants
  const canSpin = raffle.participants.length >= 2

  return (
    <div className="flex flex-col gap-5">
      <Link
        to={paths.raffles}
        className={cn(buttonVariants({ variant: 'ghost' }), '-ml-3 self-start')}
      >
        <ArrowLeft aria-hidden="true" />
        Volver
      </Link>

      <PageHeader
        title={raffle.name}
        detail={
          raffle.prize ? (
            <span className="inline-flex items-center gap-1.5">
              <Gift aria-hidden="true" className="size-4 text-primary" />
              Premio: {raffle.prize}
            </span>
          ) : undefined
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Card>
          <CardContent className="flex flex-col items-center gap-5">
            <RaffleWheel participants={wheelParticipants} rotation={rotation} />
            <Button
              ref={spinButtonRef}
              size="lg"
              disabled={!canSpin || isBusy}
              focusableWhenDisabled
              onClick={() => startSpin(raffle.participants)}
              className="w-full max-w-xs"
            >
              <RotateCw aria-hidden="true" className={cn(isBusy && 'animate-spin')} />
              {isBusy ? 'Girando…' : 'Girar'}
            </Button>
            {!canSpin && (
              <p className="text-center text-sm text-muted-foreground">
                Agrega al menos dos participantes para girar.
              </p>
            )}
            <p aria-live="polite" className="sr-only">
              {announcement}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <RaffleParticipants
              participants={raffle.participants}
              disabled={isBusy}
              onAdd={(names) =>
                updateRaffle(raffle.id, (current) => ({
                  ...current,
                  participants: [...current.participants, ...toParticipants(names)],
                }))
              }
              onRemove={removeParticipant}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          <section aria-labelledby={winnersHeadingId} className="flex flex-col gap-3">
            <h2 id={winnersHeadingId} className="font-heading text-xl font-semibold">
              Ganadores
            </h2>
            {raffle.winners.length === 0 ? (
              <p className="text-muted-foreground">Todavía no hay ganadores.</p>
            ) : (
              <ol className="divide-y divide-border">
                {raffle.winners.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-medium break-words">
                      <Trophy aria-hidden="true" className="size-4 shrink-0 text-primary" />
                      {entry.name}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {formatDateTime(entry.wonAt)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </CardContent>
      </Card>

      <RaffleWinnerDialog
        winnerName={winner?.name ?? null}
        prize={raffle.prize}
        open={isResultOpen}
        onClose={() => setIsResultOpen(false)}
        onRemoveAndSpin={
          canRemoveAndSpin
            ? () => {
                setIsResultOpen(false)
                if (winner) removeParticipant(winner.id)
                startSpin(remainingAfterWinner)
              }
            : undefined
        }
        finalFocus={spinButtonRef}
      />
    </div>
  )
}

function RafflePage() {
  const { id = '' } = useParams()
  const { raffles, error } = useRaffles()
  const raffle = raffles.find((item) => item.id === id)

  if (!raffle) {
    return (
      <>
        <RaffleStorageAlert error={error} />
        <NotFoundState
          title="Sorteo no encontrado"
          message="Este sorteo no está guardado en este dispositivo. Puede que se haya eliminado o que se haya creado en otro dispositivo."
          to={paths.raffles}
          action="Ir a la lista de sorteos"
        />
      </>
    )
  }

  return (
    <>
      <RaffleStorageAlert error={error} />
      {/* Each raffle gets its own wheel state. */}
      <RaffleView key={raffle.id} raffle={raffle} />
    </>
  )
}

export default RafflePage
