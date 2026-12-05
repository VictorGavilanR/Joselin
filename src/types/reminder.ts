/** Row of the `meetings` table. */
export interface Meeting {
  id: string
  title: string
  /** Local calendar date, `YYYY-MM-DD`. */
  meeting_date: string
  /** Local time, `HH:MM:SS` as the database returns it. */
  meeting_time: string
  note: string | null
  created_at: string
  updated_at: string
}

/** Columns the meeting form writes; the database fills in the rest. */
export type MeetingFields = Pick<Meeting, 'title' | 'meeting_date' | 'meeting_time' | 'note'>

/** The brands the owner pays for her orders: a fixed list, not `brands`. */
export type PaymentBrand = 'natura' | 'esika'

/** Row of the `payment_reminders` table. */
export interface PaymentReminder {
  id: string
  brand: PaymentBrand
  /** Whole CLP. */
  total: number
  /** Local calendar date, `YYYY-MM-DD`. */
  due_date: string
  note: string | null
  /** When it was marked as paid; `null` while pending. */
  paid_at: string | null
  created_at: string
  updated_at: string
}

/** Columns the payment form writes; `paid_at` changes apart from it. */
export type PaymentReminderFields = Pick<PaymentReminder, 'brand' | 'total' | 'due_date' | 'note'>
