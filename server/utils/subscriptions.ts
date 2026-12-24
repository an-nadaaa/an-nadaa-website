import Stripe from "stripe"

type SessionDonor = {
  stripeCustomerId?: string | null
  documentId?: string | null
}

/**
 * Whether a monthly donation belongs to the signed-in donor. The user id is
 * checked too, because some donors have older donations under another customer.
 */
function ownsSubscription(
  subscription: Stripe.Subscription,
  donor: SessionDonor
) {
  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id
  return (
    (!!donor.stripeCustomerId && donor.stripeCustomerId === customerId) ||
    (!!donor.documentId && donor.documentId === subscription.metadata?.userId)
  )
}

/** The donor's own monthly donation, or null if missing or someone else's. */
export async function findOwnSubscription(
  stripe: Stripe,
  subscriptionId: string,
  donor: SessionDonor
): Promise<Stripe.Subscription | null> {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId)
    return ownsSubscription(subscription, donor) ? subscription : null
  } catch (error) {
    if (
      error instanceof Stripe.errors.StripeError &&
      error.code === "resource_missing"
    ) {
      return null
    }
    throw error
  }
}
