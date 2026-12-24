import Stripe from "stripe"

const stripe = new Stripe(useRuntimeConfig().STRIPE_SK as string)

export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  const customerId = user.user.stripeCustomerId
  const id = getRouterParam(event, "id")

  const result =
    customerId && id
      ? await removeSavedCard(stripe, customerId, id)
      : "not-found"

  if (result === "not-found") {
    throw createError({ statusCode: 404, statusMessage: "Card not found" })
  }
  if (result === "in-use") {
    throw createError({
      statusCode: 409,
      statusMessage: "This card pays for a monthly donation",
    })
  }
  return { success: true }
})
