import type Stripe from "stripe"

export type SavedCard = {
  id: string
  brand: string
  last4: string
  expMonth: number
  expYear: number
  isExpired: boolean
  /** True while an ongoing monthly donation charges this card. */
  usedForMonthly: boolean
}

const cardKey = (method: Stripe.PaymentMethod) =>
  method.card?.fingerprint ?? method.id

/**
 * Cards the donor chose to save. Stripe also attaches the card of every
 * monthly donation to the customer, so only the ones marked for reuse
 * (allow_redisplay) are offered.
 */
async function listSavedMethods(stripe: Stripe, customerId: string) {
  return stripe.customers
    .listPaymentMethods(customerId, {
      type: "card",
      allow_redisplay: "always",
      limit: 100,
    })
    .autoPagingToArray({ limit: 1000 })
}

async function listMethodIdsInUse(stripe: Stripe, customerId: string) {
  const subscriptions = await stripe.subscriptions
    .list({ customer: customerId, limit: 100 })
    .autoPagingToArray({ limit: 1000 })
  return new Set(
    subscriptions
      .filter((s) => ["active", "past_due", "unpaid"].includes(s.status))
      .map((s) =>
        typeof s.default_payment_method === "string"
          ? s.default_payment_method
          : s.default_payment_method?.id
      )
  )
}

export async function listSavedCards(
  stripe: Stripe,
  customerId: string
): Promise<SavedCard[]> {
  const [methods, inUse] = await Promise.all([
    listSavedMethods(stripe, customerId),
    listMethodIdsInUse(stripe, customerId),
  ])
  const usedKeys = new Set(
    methods.filter((m) => inUse.has(m.id)).map((m) => cardKey(m))
  )
  const now = new Date()
  const thisMonth = now.getFullYear() * 12 + now.getMonth() + 1

  // Saving the same card twice creates two methods. Show the newest only.
  const newestFirst = [...methods].sort((a, b) => b.created - a.created)
  const unique = new Map<string, SavedCard>()
  for (const method of newestFirst) {
    const key = cardKey(method)
    if (!method.card || unique.has(key)) continue
    const { brand, last4, exp_month, exp_year } = method.card
    unique.set(key, {
      id: method.id,
      brand,
      last4,
      expMonth: exp_month,
      expYear: exp_year,
      isExpired: exp_year * 12 + exp_month < thisMonth,
      usedForMonthly: usedKeys.has(key),
    })
  }
  return [...unique.values()]
}

/** Removes a saved card, including older copies of the same card. */
export async function removeSavedCard(
  stripe: Stripe,
  customerId: string,
  methodId: string
): Promise<"removed" | "not-found" | "in-use"> {
  const methods = await listSavedMethods(stripe, customerId)
  const target = methods.find((m) => m.id === methodId)
  if (!target) return "not-found"

  const copies = methods.filter((m) => cardKey(m) === cardKey(target))
  const inUse = await listMethodIdsInUse(stripe, customerId)
  if (copies.some((m) => inUse.has(m.id))) return "in-use"

  for (const method of copies) await stripe.paymentMethods.detach(method.id)
  return "removed"
}
