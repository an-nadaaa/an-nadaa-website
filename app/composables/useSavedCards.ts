import type { SavedCard } from "@@/server/utils/savedCards"

const BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
}

export function savedCardLabel(card: SavedCard) {
  return `${BRANDS[card.brand] ?? "Card"} •••• ${card.last4}`
}

export function savedCardExpiry(card: SavedCard) {
  const month = String(card.expMonth).padStart(2, "0")
  return `${card.isExpired ? "Expired" : "Expires"} ${month}/${card.expYear % 100}`
}

/** The signed-in donor's saved cards. Stays empty for guests. */
export function useSavedCards() {
  const { loggedIn } = useUserSession()
  return useAsyncData<SavedCard[]>(
    "saved-cards",
    async () => {
      if (!loggedIn.value) return []
      return (await $fetch("/api/dashboard/payment-methods")).data
    },
    { lazy: true, server: false, default: () => [] }
  )
}
