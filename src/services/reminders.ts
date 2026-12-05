import { supabase } from '../lib/supabase.ts'
import type {
  Meeting,
  MeetingFields,
  PaymentReminder,
  PaymentReminderFields,
} from '../types/reminder.ts'
import { SAVE_TIMEOUT_MS, toRecordError, toSaveResult, type WriteResult } from './saveResult.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type ReminderTable = 'meetings' | 'payment_reminders'

/** One row, or `null` if there is none with that id. */
async function getRow<T>(table: ReminderTable, id: string) {
  // Not an id at all: the database would answer with an error, not "missing".
  if (!UUID.test(id)) return null

  const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle<T>()

  if (error) throw error
  return data
}

async function insertRow(table: ReminderTable, row: object): Promise<WriteResult> {
  // Reading the row back is what confirms the write.
  const response = await supabase
    .from(table)
    .insert(row)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toRecordError(response) ?? toSaveResult(response)
}

async function updateRow(table: ReminderTable, id: string, changes: object): Promise<WriteResult> {
  // `single` fails if no row was updated, which reads as "not found".
  const response = await supabase
    .from(table)
    .update(changes)
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toRecordError(response) ?? toSaveResult(response)
}

async function deleteRow(table: ReminderTable, id: string): Promise<WriteResult> {
  // `single` fails if no row was deleted, which reads as "not found".
  const response = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toRecordError(response) ?? toSaveResult(response)
}

/** Every meeting, the nearest first; the app splits upcoming and past. */
export async function listMeetings() {
  const { data, error } = await supabase
    .from('meetings')
    .select('*')
    .order('meeting_date')
    .order('meeting_time')
    .overrideTypes<Meeting[], { merge: false }>()

  if (error) throw error
  return data
}

export const getMeeting = (id: string) => getRow<Meeting>('meetings', id)
export const createMeeting = (meeting: MeetingFields) => insertRow('meetings', meeting)
export const updateMeeting = (id: string, changes: MeetingFields) =>
  updateRow('meetings', id, changes)
export const deleteMeeting = (id: string) => deleteRow('meetings', id)

/** Every payment reminder by due date; the app splits pending and paid. */
export async function listPaymentReminders() {
  const { data, error } = await supabase
    .from('payment_reminders')
    .select('*')
    .order('due_date')
    .overrideTypes<PaymentReminder[], { merge: false }>()

  if (error) throw error
  return data
}

export const getPaymentReminder = (id: string) =>
  getRow<PaymentReminder>('payment_reminders', id)
export const createPaymentReminder = (payment: PaymentReminderFields) =>
  insertRow('payment_reminders', payment)
export const updatePaymentReminder = (id: string, changes: PaymentReminderFields) =>
  updateRow('payment_reminders', id, changes)
export const deletePaymentReminder = (id: string) => deleteRow('payment_reminders', id)

/** Marks a payment as paid now, or as pending again. */
export const setPaymentPaid = (id: string, isPaid: boolean) =>
  updateRow('payment_reminders', id, { paid_at: isPaid ? new Date().toISOString() : null })
