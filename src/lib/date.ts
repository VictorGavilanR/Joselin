// Expiry dates are calendar dates (`YYYY-MM-DD`). They are handled as UTC so the
// device's time zone never moves them to another day.

const EXPIRES_SOON_DAYS = 90

const dateFormat = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatDate(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`))
}

export type ExpiryStatus = 'expired' | 'soon' | 'ok'

/** A product is still good on its expiry date. */
export function expiryStatus(date: string, now = new Date()): ExpiryStatus {
  // Today and the limit are taken from the device's local calendar day.
  const dayFromToday = (days: number) =>
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days))
      .toISOString()
      .slice(0, 10)

  if (date < dayFromToday(0)) return 'expired'
  return date <= dayFromToday(EXPIRES_SOON_DAYS) ? 'soon' : 'ok'
}

/** Today as `YYYY-MM-DD`, from the device's local calendar day. */
export function todayISO(now = new Date()) {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    .toISOString()
    .slice(0, 10)
}

const shortDateFormat = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'UTC',
})

/** A calendar date as day and month, e.g. "15-01". */
export function formatShortDate(date: string) {
  return shortDateFormat.format(new Date(`${date}T00:00:00Z`))
}

/**
 * A half-typed native date input reports an empty value. Check this before saving
 * so the date is not silently dropped.
 */
export function isIncompleteDate(inputId: string) {
  const input = document.getElementById(inputId)
  return input instanceof HTMLInputElement && input.validity.badInput
}

const longDateFormat = new Intl.DateTimeFormat('es-CL', { dateStyle: 'full' })

/** Today in words, from the device's local time. */
export function formatLongDate(date: Date) {
  return longDateFormat.format(date)
}

export function greeting(date: Date) {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return 'Buenos días'
  return hour >= 12 && hour < 20 ? 'Buenas tardes' : 'Buenas noches'
}

const dateTimeFormat = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** A moment (timestamp) as a date and time of the device's local time. */
export function formatDateTime(timestamp: string) {
  return dateTimeFormat.format(new Date(timestamp))
}

const dayFormat = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** The calendar day of a moment (timestamp), in the device's local time. */
export function formatDay(timestamp: string) {
  return dayFormat.format(new Date(timestamp))
}
