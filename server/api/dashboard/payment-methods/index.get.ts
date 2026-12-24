import Stripe from "stripe"

const stripe = new Stripe(useRuntimeConfig().STRIPE_SK as string)

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const customerId = user.user.stripeCustomerId
  return { data: customerId ? await listSavedCards(stripe, customerId) : [] }
})
