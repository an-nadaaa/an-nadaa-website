/** Donation statuses stored by the backend's Stripe webhook. */
export type DonationStatus =
  | "success"
  | "rejected"
  | "canceled"
  | "pending"
  | "refunded"
  | "partially_refunded"
  | "disputed"

const STATUS_DISPLAY = {
  success: { label: "Success", variant: "payment-success" },
  rejected: { label: "Failed", variant: "payment-failed" },
  canceled: { label: "Canceled", variant: "payment-refunded" },
  pending: { label: "Pending", variant: "payment-pending" },
  refunded: { label: "Refunded", variant: "payment-refunded" },
  partially_refunded: {
    label: "Partially refunded",
    variant: "payment-refunded",
  },
  disputed: { label: "Disputed", variant: "payment-pending" },
} as const

export function donationStatusDisplay(status: unknown) {
  return (
    STATUS_DISPLAY[status as DonationStatus] ?? {
      label: "Unknown",
      variant: "payment-refunded" as const,
    }
  )
}

type DonationAmounts = {
  donationStatus?: unknown
  amount?: unknown
  amountUSD?: unknown
  refundedAmount?: unknown
}

/** Share of the donation An-Nadaa still holds: 0 for failed, 1 for paid. */
function keptShare(donation: DonationAmounts): number {
  if (donation.donationStatus === "success") return 1
  if (donation.donationStatus !== "partially_refunded") return 0
  const amount = Number(donation.amount) || 0
  const refunded = Number(donation.refundedAmount) || 0
  return amount > 0 ? Math.max(0, amount - refunded) / amount : 0
}

export function isReceivedDonation(donation: DonationAmounts): boolean {
  return keptShare(donation) > 0
}

/** What the donation is worth now, without failed or refunded money. */
export function receivedAmounts(donation: DonationAmounts) {
  const share = keptShare(donation)
  return {
    amount: (Number(donation.amount) || 0) * share,
    amountUSD: (Number(donation.amountUSD) || 0) * share,
  }
}
