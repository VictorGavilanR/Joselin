/** Row of the `customers` table. */
export interface Customer {
  id: string
  name: string
  phone: string | null
  address: string | null
  note: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

/** Columns the form writes; the database fills in the rest. */
export type CustomerFields = Pick<Customer, 'name' | 'phone' | 'address' | 'note'>
