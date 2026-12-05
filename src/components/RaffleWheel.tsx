import { useMemo } from 'react'
import { pointOnCircle, sectorAtPointer } from '../lib/wheel.ts'
import type { Participant } from '../types/raffle.ts'

/** Above this many entries the names no longer fit inside the sectors. */
export const MAX_NAMED_SECTORS = 24
const MAX_LABEL_CHARS = 14

const CX = 200
const CY = 212
const RADIUS = 186
const HUB_RADIUS = 24

/** Sector fill and its text color, from the theme tokens. */
const COLORS = [
  { sector: 'fill-primary', text: 'fill-primary-foreground' },
  { sector: 'fill-accent', text: 'fill-foreground' },
  { sector: 'fill-muted', text: 'fill-foreground' },
]

/** The color of each sector, so that no two neighbors match (first and last included). */
function colorAt(index: number, count: number) {
  // With a remainder of one, the last sector would repeat the first color.
  if (count > 1 && index === count - 1 && count % COLORS.length === 1) return COLORS[1]
  return COLORS[index % COLORS.length]
}

function sectorPath(index: number, count: number) {
  const sector = 360 / count
  const start = pointOnCircle(CX, CY, RADIUS, index * sector)
  const end = pointOnCircle(CX, CY, RADIUS, (index + 1) * sector)
  const largeArc = sector > 180 ? 1 : 0
  return `M ${CX} ${CY} L ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y} Z`
}

function shortLabel(name: string) {
  return name.length > MAX_LABEL_CHARS ? `${name.slice(0, MAX_LABEL_CHARS - 1)}…` : name
}

interface RaffleWheelProps {
  participants: Participant[]
  /** Clockwise rotation in degrees; it only grows, spin after spin. */
  rotation: number
}

/** The raffle wheel: one sector per entry and a fixed pointer at the top. */
function RaffleWheel({ participants, rotation }: RaffleWheelProps) {
  const count = participants.length
  const showNames = count <= MAX_NAMED_SECTORS

  // Drawn once per list of entries; spinning only changes the rotation.
  const sectors = useMemo(() => {
    if (count === 0) return null
    const sector = 360 / count
    const fontSize = Math.min(18, Math.max(12, sector * 0.9))
    return participants.map((participant, index) => {
      const color = colorAt(index, count)
      const middle = index * sector + sector / 2
      return (
        <g key={participant.id}>
          {count === 1 ? (
            <circle cx={CX} cy={CY} r={RADIUS} className={color.sector} />
          ) : (
            <path
              d={sectorPath(index, count)}
              className={`${color.sector} stroke-card`}
              strokeWidth={2}
            />
          )}
          {showNames && (
            // Reads from the hub toward the rim along the sector's middle.
            <text
              transform={`rotate(${middle - 90} ${CX} ${CY})`}
              x={CX + RADIUS - 16}
              y={CY}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={fontSize}
              className={`${color.text} font-sans font-semibold`}
            >
              {shortLabel(participant.name)}
            </text>
          )}
        </g>
      )
    })
  }, [participants, count, showNames])

  const atPointer = count > 0 ? participants[sectorAtPointer(rotation, count)] : null
  const label =
    count === 0
      ? 'Ruleta vacía'
      : `Ruleta con ${count === 1 ? '1 participante' : `${count} participantes`}`

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <svg
        viewBox="0 0 400 406"
        role="img"
        aria-label={label}
        className="w-full max-w-[26rem] select-none"
      >
        <circle
          cx={CX}
          cy={CY}
          r={RADIUS + 4}
          className="fill-card stroke-border"
          strokeWidth={2}
        />
        <g transform={`rotate(${rotation} ${CX} ${CY})`}>
          {sectors ?? <circle cx={CX} cy={CY} r={RADIUS} className="fill-muted" />}
        </g>
        <circle
          cx={CX}
          cy={CY}
          r={HUB_RADIUS}
          className="fill-card stroke-border"
          strokeWidth={2}
        />
        <circle cx={CX} cy={CY} r={7} className="fill-primary" />
        {/* The pointer, fixed at the top. */}
        <path
          d={`M ${CX - 16} 6 L ${CX + 16} 6 L ${CX} 46 Z`}
          strokeLinejoin="round"
          strokeWidth={3}
          className="fill-foreground stroke-card"
        />
      </svg>
      {!showNames && atPointer && (
        // Names do not fit in the sectors, so the one at the pointer is shown here.
        <p aria-hidden="true" className="max-w-full text-center text-lg font-semibold break-words">
          {atPointer.name}
        </p>
      )}
    </div>
  )
}

export default RaffleWheel
