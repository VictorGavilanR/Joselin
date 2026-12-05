import { supabase } from '../lib/supabase.ts'
import type { AccountPayment } from '../lib/customerAccount.ts'
import type { CustomerBalance, NewPayment, Payment, Sale } from '../types/sale.ts'
import { SAVE_TIMEOUT_MS, toRecordError, toSaveResult } from './saveResult.ts'

/** What each customer owes, by customer id. */
export async function listCustomerBalances() {
  const { data, error } = await supabase
    .from('customer_balances')
    .select('customer_id, balance')
    .overrideTypes<Pick<CustomerBalance, 'customer_id' | 'balance'>[], { merge: false }>()

  if (error) throw error
  return new Map(data.map((row) => [row.customer_id, Number(row.balance)]))
}

/** Every payment, with what the sale list needs to see what each sale still owes. */
export async function listPaymentsForAllocation() {
  const { data, error } = await supabase
    .from('payments')
    .select('customer_id, sale_id, kind, amount, voided_at')
    .overrideTypes<AccountPayment[], { merge: false }>()

  if (error) throw error
  return data
}

/** A sale as the customer's account shows it. */
export type AccountHistorySale = Pick<
  Sale,
  'id' | 'customer_id' | 'sold_at' | 'total' | 'due_date' | 'voided_at'
> & { items: { quantity: number }[] }

export interface CustomerAccountData {
  /** Newest first. */
  sales: AccountHistorySale[]
  /** Newest first. */
  payments: Payment[]
}

/** The customer's sales and payments, voided ones included. */
export async function getCustomerAccount(customerId: string): Promise<CustomerAccountData> {
  const [sales, payments] = await Promise.all([
    supabase
      .from('sales')
      .select('id, customer_id, sold_at, total, due_date, voided_at, items:sale_items(quantity)')
      .eq('customer_id', customerId)
      .order('sold_at', { ascending: false })
      .overrideTypes<AccountHistorySale[], { merge: false }>(),
    supabase
      .from('payments')
      .select('*')
      .eq('customer_id', customerId)
      .order('paid_at', { ascending: false })
      .overrideTypes<Payment[], { merge: false }>(),
  ])

  if (sales.error) throw sales.error
  if (payments.error) throw payments.error
  return { sales: sales.data, payments: payments.data }
}

/** Why the server refused a payment, from the message `record_payment` raises. */
export type PaymentRejection =
  | 'invalid_amount'
  | 'payment_method_required'
  | 'invalid_paid_on'
  | 'invalid_note'
  | 'customer_not_found'
  | 'amount_above_balance'
  | 'no-session'
  | 'other'

export type RecordPaymentResult =
  | { status: 'saved' }
  | { status: 'unconfirmed' }
  | {
      status: 'rejected'
      reason: PaymentRejection
      /** The current balance (`amount_above_balance`). */
      balance?: number
    }

const REJECTIONS: PaymentRejection[] = [
  'invalid_amount',
  'payment_method_required',
  'invalid_paid_on',
  'invalid_note',
  'customer_not_found',
  'amount_above_balance',
]

/** Records a payment ("abono") towards the customer's balance. */
export async function recordPayment(payment: NewPayment): Promise<RecordPaymentResult> {
  const response = await supabase
    .rpc('record_payment', {
      p_customer_id: payment.customer_id,
      p_amount: payment.amount,
      p_method: payment.method,
      p_paid_on: payment.paid_on,
      p_note: payment.note,
    })
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))

  const result = toSaveResult(response)
  if (result === 'saved') return { status: 'saved' }
  if (result === 'unconfirmed' || !response.error) return { status: 'unconfirmed' }

  if (toRecordError(response) === 'no-session') return { status: 'rejected', reason: 'no-session' }

  const { message, hint } = response.error
  const reason = REJECTIONS.find((known) => known === message) ?? 'other'
  const balance = hint ? Number(hint) : NaN

  return {
    status: 'rejected',
    reason,
    balance: reason === 'amount_above_balance' && Number.isInteger(balance) ? balance : undefined,
  }
}
