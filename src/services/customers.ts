import { supabase } from '../lib/supabase.ts'
import type { Customer, CustomerFields } from '../types/customer.ts'
import { SAVE_TIMEOUT_MS, toSaveResult } from './saveResult.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function listCustomers(isActive: boolean) {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('is_active', isActive)
    .order('name')
    .overrideTypes<Customer[], { merge: false }>()

  if (error) throw error
  return data
}

export function listActiveCustomers() {
  return listCustomers(true)
}

export function listInactiveCustomers() {
  return listCustomers(false)
}

/** An active customer, or `null` if there is none with that id. */
export async function getActiveCustomer(id: string) {
  // Not an id at all: the database would answer with an error, not "missing".
  if (!UUID.test(id)) return null

  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle<Customer>()

  if (error) throw error
  return data
}

export async function createCustomer(customer: CustomerFields) {
  // Reading the row back is what confirms the write.
  const response = await supabase
    .from('customers')
    .insert(customer)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}

export async function updateCustomer(id: string, changes: CustomerFields) {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('customers')
    .update(changes)
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}

/** Deactivates or reactivates a customer. */
export async function setCustomerActive(id: string, isActive: boolean) {
  // `single` fails if no row was updated.
  const response = await supabase
    .from('customers')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('id')
    .abortSignal(AbortSignal.timeout(SAVE_TIMEOUT_MS))
    .single()

  return toSaveResult(response)
}
