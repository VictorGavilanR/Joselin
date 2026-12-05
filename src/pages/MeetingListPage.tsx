import { CalendarDays, CalendarPlus, Pencil, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import DeleteRecordDialog from '../components/DeleteRecordDialog.tsx'
import { MEETING_DELETION } from '../components/deletion.ts'
import EmptyList from '../components/EmptyList.tsx'
import { IN_CARD } from '../components/inCardTable.ts'
import { ShowMoreButton } from '../components/ListPaging.tsx'
import LoadError from '../components/LoadError.tsx'
import OfflineNotice from '../components/OfflineNotice.tsx'
import PageHeader from '../components/PageHeader.tsx'
import ReminderSection from '../components/ReminderSection.tsx'
import ReminderTable from '../components/ReminderTable.tsx'
import RowAction from '../components/RowAction.tsx'
import RowActionsMenu from '../components/RowActionsMenu.tsx'
import { LoadingStatus } from '../components/Spinner.tsx'
import { useLayoutData } from '../hooks/useLayoutData.ts'
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts'
import { useShowMore } from '../hooks/useShowMore.ts'
import { BADGE_ENTER } from '../lib/motion.ts'
import { formatMeetingWhen, meetingDay, splitMeetings } from '../lib/reminderStatus.ts'
import { FROM_LIST, paths } from '../lib/routes.ts'
import type { Meeting } from '../types/reminder.ts'

const upcomingText = (count: number) =>
  count === 1 ? '1 reunión próxima' : `${count} reuniones próximas`

const DAY_BADGES = {
  today: { text: 'Hoy', variant: 'warning' },
  tomorrow: { text: 'Mañana', variant: 'outline' },
} as const

function MeetingSummary({ meeting, now }: { meeting: Meeting; now: Date }) {
  const day = meetingDay(meeting, now)
  const badge = day ? DAY_BADGES[day] : null

  return (
    <>
      <span className="block font-semibold">{meeting.title}</span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground tabular-nums">
        <span className="first-letter:uppercase">{formatMeetingWhen(meeting, now)}</span>
        {badge && (
          <Badge variant={badge.variant} className={BADGE_ENTER}>
            {badge.text}
          </Badge>
        )}
      </span>
      {meeting.note && (
        <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
          {meeting.note}
        </span>
      )}
    </>
  )
}

function MeetingListPage() {
  const { meetings } = useLayoutData()
  const isOnline = useOnlineStatus()
  // Read once on opening the page: it decides what is upcoming and what past.
  const [now] = useState(() => new Date())
  // The meeting stays set while the dialog closes.
  const [target, setTarget] = useState<Meeting | null>(null)
  const [isAsking, setIsAsking] = useState(false)
  // Confirmed by the server, so hidden without waiting for the reload.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const contentRef = useRef<HTMLDivElement>(null)
  const isRowGone = useRef(false)
  const past = useShowMore('past')

  const { state } = meetings
  const { upcoming, past: pastMeetings } =
    state.status === 'ready'
      ? splitMeetings(
          state.data.filter((meeting) => !removedIds.includes(meeting.id)),
          now,
        )
      : { upcoming: [], past: [] }
  const shownPast = pastMeetings.slice(0, past.limit)

  function handleDeleted() {
    isRowGone.current = true
    setIsAsking(false)
    if (target) setRemovedIds((ids) => [...ids, target.id])
    // Also updates the home page and the notifications.
    meetings.refresh()
  }

  // After deleting, the row and its button are gone; keep the focus on the list.
  function finalFocus() {
    if (!isRowGone.current) return true
    contentRef.current?.focus({ preventScroll: true })
    return false
  }

  function renderActions(meeting: Meeting) {
    return (
      <>
        <RowAction
          label="Editar"
          ariaLabel={`Editar ${meeting.title}`}
          icon={Pencil}
          to={paths.meeting(meeting.id)}
          linkState={FROM_LIST}
          alwaysShowLabel
          className="flex-1 @4xl:flex-none"
        />
        <RowActionsMenu
          itemName={meeting.title}
          isOffline={!isOnline}
          actions={[
            {
              label: 'Eliminar',
              icon: Trash2,
              isDestructive: true,
              disabled: !isOnline,
              onSelect: () => {
                isRowGone.current = false
                setTarget(meeting)
                setIsAsking(true)
              },
            },
          ]}
        />
      </>
    )
  }

  const renderMain = (meeting: Meeting) => <MeetingSummary meeting={meeting} now={now} />

  return (
    <>
      <PageHeader
        title="Reuniones"
        detail={state.status === 'ready' ? upcomingText(upcoming.length) : undefined}
      >
        <Link
          to={paths.newMeeting}
          state={FROM_LIST}
          className={buttonVariants({ size: 'lg' })}
        >
          <CalendarPlus aria-hidden="true" />
          Nueva reunión
        </Link>
      </PageHeader>

      <OfflineNotice />

      <div ref={contentRef} tabIndex={-1} className="flex flex-col gap-5 focus:outline-none">
        {state.status === 'loading' && (
          <LoadingStatus label="Cargando reuniones…">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-20 rounded-xl" />
            ))}
          </LoadingStatus>
        )}

        {state.status === 'error' && (
          <LoadError message="No se pudieron cargar las reuniones." onRetry={meetings.retry} />
        )}

        {state.status === 'ready' && (
          <ReminderSection title="Próximas" count={upcoming.length}>
            {upcoming.length === 0 ? (
              <EmptyList icon={CalendarDays} className={IN_CARD}>
                {pastMeetings.length === 0
                  ? 'Todavía no hay reuniones. Agrega la primera.'
                  : 'No tienes reuniones próximas.'}
              </EmptyList>
            ) : (
              <ReminderTable
                heading="Reunión"
                items={upcoming}
                renderMain={renderMain}
                renderActions={renderActions}
              />
            )}
          </ReminderSection>
        )}

        {pastMeetings.length > 0 && (
          <ReminderSection title="Pasadas" count={pastMeetings.length}>
            <div ref={past.listRef}>
              <ReminderTable
                heading="Reunión"
                items={shownPast}
                renderMain={renderMain}
                renderActions={renderActions}
              />
              <ShowMoreButton
                remaining={pastMeetings.length - shownPast.length}
                onClick={past.showMore}
              />
            </div>
          </ReminderSection>
        )}
      </div>

      <DeleteRecordDialog
        subject={MEETING_DELETION}
        item={target && { id: target.id, name: target.title }}
        open={isAsking}
        onClose={() => setIsAsking(false)}
        onDeleted={handleDeleted}
        // Shows what the server has.
        onUnconfirmed={meetings.refresh}
        onNotFound={meetings.refresh}
        finalFocus={finalFocus}
      />
    </>
  )
}

export default MeetingListPage
