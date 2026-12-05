import type { Meeting, PaymentBrand, PaymentReminder } from '../types/reminder.ts'
import { formatCLP } from './currency.ts'
import { dayFromToday, formatWeekdayDate, localTime } from './date.ts'

// Dates and times are local calendar values (Chile), compared as text with the
// device's local day and time: never converted through UTC.

/** A pending payment due within this many days "vence pronto". */
export const PAYMENT_SOON_DAYS = 7

export const PAYMENT_BRANDS: { value: PaymentBrand; label: string }[] = [
  { value: 'natura', label: 'Natura' },
  { value: 'esika', label: 'Ésika' },
]

export const brandLabel = (brand: PaymentBrand) =>
  PAYMENT_BRANDS.find((option) => option.value === brand)?.label ?? brand

/** `HH:MM` of a time the database returns as `HH:MM:SS`. */
export const shortTime = (time: string) => time.slice(0, 5)

/** "martes 9 de diciembre · 18:30". */
export function formatMeetingWhen(meeting: Meeting, now = new Date()) {
  return `${formatWeekdayDate(meeting.meeting_date, now)} · ${shortTime(meeting.meeting_time)}`
}

/** A meeting is past once its date and time are earlier than now. */
export function isPastMeeting(meeting: Meeting, now = new Date()) {
  const moment = `${meeting.meeting_date} ${shortTime(meeting.meeting_time)}`
  return moment < `${dayFromToday(0, now)} ${localTime(now)}`
}

export type MeetingDay = 'today' | 'tomorrow' | null

/** "Hoy" or "Mañana", for the badges. */
export function meetingDay(meeting: Meeting, now = new Date()): MeetingDay {
  if (meeting.meeting_date === dayFromToday(0, now)) return 'today'
  return meeting.meeting_date === dayFromToday(1, now) ? 'tomorrow' : null
}

const byMoment = (a: Meeting, b: Meeting) =>
  `${a.meeting_date} ${a.meeting_time}`.localeCompare(`${b.meeting_date} ${b.meeting_time}`)

/** Upcoming meetings, the nearest first; past ones, the most recent first. */
export function splitMeetings(meetings: Meeting[], now = new Date()) {
  const upcoming = meetings.filter((meeting) => !isPastMeeting(meeting, now)).sort(byMoment)
  const past = meetings
    .filter((meeting) => isPastMeeting(meeting, now))
    .sort((a, b) => byMoment(b, a))
  return { upcoming, past }
}

/** Today's meetings that have not started yet. */
export function meetingsLeftToday(meetings: Meeting[], now = new Date()) {
  return splitMeetings(meetings, now).upcoming.filter(
    (meeting) => meetingDay(meeting, now) === 'today',
  )
}

/** `overdue`: due before today. `soon`: due today or within 7 days. */
export type PaymentStatus = 'paid' | 'overdue' | 'soon' | 'later'

export function paymentStatus(payment: PaymentReminder, now = new Date()): PaymentStatus {
  if (payment.paid_at) return 'paid'
  if (payment.due_date < dayFromToday(0, now)) return 'overdue'
  return payment.due_date <= dayFromToday(PAYMENT_SOON_DAYS, now) ? 'soon' : 'later'
}

const byDueDate = (a: PaymentReminder, b: PaymentReminder) =>
  a.due_date.localeCompare(b.due_date)

/** Pending payments by due date; paid ones, the most recently paid first. */
export function splitPayments(payments: PaymentReminder[]) {
  const pending = payments.filter((payment) => !payment.paid_at).sort(byDueDate)
  const paid = payments
    .filter((payment) => payment.paid_at)
    .sort((a, b) => (b.paid_at ?? '').localeCompare(a.paid_at ?? ''))
  return { pending, paid }
}

/** "Pago Natura de $120.000", to name a payment in dialogs and buttons. */
export const paymentName = (payment: PaymentReminder) =>
  `Pago ${brandLabel(payment.brand)} de ${formatCLP(payment.total)}`

const paidDateFormat = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** The local day a payment was marked as paid (a moment, not a calendar date). */
export const formatPaidDate = (paidAt: string) => paidDateFormat.format(new Date(paidAt))
