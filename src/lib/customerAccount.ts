import type { Payment, Sale } from '../types/sale.ts'

// How a customer's payments cover her sales, for display only: the server
// keeps payments on the customer's balance, not on a sale.
//
// Rules, in order:
// 1. A payment linked to a sale (what was paid when the sale was made) covers
//    that sale first. Anything left over, or a payment of a voided sale, goes
//    to the customer's credit.
// 2. Payments without a sale (abonos) go to the customer's credit; refunds
//    take from it.
// 3. The credit covers the customer's sales oldest first (FIFO). If refunds
//    made it negative, it uncovers sales newest first.
// A sale without a customer can only use its own linked payment.

export type AccountSale = Pick<Sale, 'id' | 'customer_id' | 'sold_at' | 'total' | 'voided_at'>
export type AccountPayment = Pick<
  Payment,
  'customer_id' | 'sale_id' | 'kind' | 'amount' | 'voided_at'
>

/** Oldest first; ISO timestamps compare as text, ties go by id. */
const byOldest = (a: AccountSale, b: AccountSale) =>
  a.sold_at === b.sold_at ? (a.id < b.id ? -1 : 1) : a.sold_at < b.sold_at ? -1 : 1

/**
 * What is still owed of each non-voided sale (0 when covered), by sale id.
 * Voided sales are left out.
 */
export function remainingBySale(
  sales: AccountSale[],
  payments: AccountPayment[],
): Map<string, number> {
  const live = new Map(sales.filter((sale) => !sale.voided_at).map((sale) => [sale.id, sale]))
  const paid = new Map<string, number>([...live.keys()].map((id) => [id, 0]))
  const credit = new Map<string, number>()

  const addCredit = (customerId: string | null, amount: number) => {
    if (customerId) credit.set(customerId, (credit.get(customerId) ?? 0) + amount)
  }

  // 1 and 2.
  for (const payment of payments) {
    if (payment.voided_at) continue

    if (payment.kind === 'refund') {
      addCredit(payment.customer_id, -payment.amount)
      continue
    }

    const sale = payment.sale_id ? live.get(payment.sale_id) : undefined
    if (!sale) {
      addCredit(payment.customer_id, payment.amount)
      continue
    }

    const covered = Math.min(payment.amount, sale.total - (paid.get(sale.id) ?? 0))
    paid.set(sale.id, (paid.get(sale.id) ?? 0) + covered)
    addCredit(payment.customer_id ?? sale.customer_id, payment.amount - covered)
  }

  // 3.
  const salesByCustomer = new Map<string, AccountSale[]>()
  for (const sale of live.values()) {
    if (!sale.customer_id) continue
    const list = salesByCustomer.get(sale.customer_id) ?? []
    list.push(sale)
    salesByCustomer.set(sale.customer_id, list)
  }

  for (const [customerId, customerSales] of salesByCustomer) {
    let left = credit.get(customerId) ?? 0
    const ordered = customerSales.toSorted(byOldest)

    if (left > 0) {
      for (const sale of ordered) {
        if (left === 0) break
        const covered = Math.min(left, sale.total - (paid.get(sale.id) ?? 0))
        paid.set(sale.id, (paid.get(sale.id) ?? 0) + covered)
        left -= covered
      }
    } else if (left < 0) {
      for (const sale of ordered.toReversed()) {
        if (left === 0) break
        const uncovered = Math.min(-left, paid.get(sale.id) ?? 0)
        paid.set(sale.id, (paid.get(sale.id) ?? 0) - uncovered)
        left += uncovered
      }
    }
  }

  return new Map(
    [...live.values()].map((sale) => [sale.id, sale.total - (paid.get(sale.id) ?? 0)]),
  )
}

/**
 * What a customer owes, with the same formula as the `customer_balances` view:
 * non-voided sale totals − non-voided payments + non-voided refunds. Below 0
 * when she paid more than she bought.
 */
export function customerBalance(sales: AccountSale[], payments: AccountPayment[]) {
  const bought = sales.reduce((sum, sale) => sum + (sale.voided_at ? 0 : sale.total), 0)
  const paid = payments.reduce(
    (sum, payment) =>
      payment.voided_at ? sum : sum + (payment.kind === 'refund' ? -payment.amount : payment.amount),
    0,
  )
  return bought - paid
}

/**
 * Earliest approximate collection date (`YYYY-MM-DD`) among the sales that
 * still owe something, or `null`.
 */
export function nextDueDate(
  sales: (AccountSale & { due_date: string | null })[],
  remaining: Map<string, number>,
) {
  let earliest: string | null = null
  for (const sale of sales) {
    if (!sale.due_date || (remaining.get(sale.id) ?? 0) <= 0) continue
    if (earliest === null || sale.due_date < earliest) earliest = sale.due_date
  }
  return earliest
}
