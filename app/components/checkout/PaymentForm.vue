<template>
  <Card class="gap-y-3 mx-auto w-full">
    <CardHeader>
      <CardTitle class="font-normal">Payment Details</CardTitle>
    </CardHeader>
    <CardContent>
      <form @submit.prevent="handleSubmit">
        <div
          :class="{ 'opacity-50 pointer-events-none': loading }"
          class="grid gap-4"
        >
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <FormField v-slot="{ componentField }" name="firstName">
                <FormItem>
                  <FormLabel
                    >First Name<span class="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      placeholder="First name"
                      v-bind="componentField"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
            <div class="space-y-2">
              <FormField v-slot="{ componentField }" name="lastName">
                <FormItem>
                  <FormLabel
                    >Last Name<span class="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      v-bind="componentField"
                      placeholder="Last name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>
          <div class="space-y-2">
            <FormField v-slot="{ componentField }" name="email">
              <FormItem>
                <FormLabel>Email<span class="text-red-500">*</span> </FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    v-bind="componentField"
                    placeholder="Enter your email"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
          <div class="space-y-2">
            <FormField v-slot="{ componentField }" name="phoneNumber">
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl>
                  <PhoneInput v-bind="componentField" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
          <div>
            <template v-if="isZakatOnlyCause">
              <TooltipProvider>
                <TooltipRoot :delay-duration="0">
                  <TooltipTrigger as-child>
                    <span
                      :class="[zakatBoxClass, 'opacity-50 cursor-not-allowed']"
                    >
                      <Checkbox id="zakat-only" :checked="true" disabled />
                      <label
                        for="zakat-only"
                        class="cursor-not-allowed"
                      >
                        This is a Zakat donation
                      </label>
                    </span>
                  </TooltipTrigger>
                  <TooltipPortal>
                    <TooltipContent
                      class="px-2 py-1 text-xs text-white bg-gray-900 rounded z-[100] max-w-[240px]"
                      :side-offset="5"
                    >
                      This cause is only accepting Zakat donations.
                    </TooltipContent>
                  </TooltipPortal>
                </TooltipRoot>
              </TooltipProvider>
            </template>
            <template v-else-if="isZakatEligible">
              <label
                for="zakat"
                :class="[
                  zakatBoxClass,
                  'cursor-pointer transition-colors hover:bg-primary/10',
                  isZakat && 'bg-primary/10',
                ]"
              >
                <Checkbox id="zakat" v-model:checked="isZakat" />
                This is a Zakat donation
              </label>
            </template>
            <TooltipProvider v-else>
              <TooltipRoot :delay-duration="0">
                <TooltipTrigger as-child>
                  <span
                    :class="[zakatBoxClass, 'opacity-50 cursor-not-allowed']"
                  >
                    <Checkbox id="zakat-disabled" disabled />
                    <label
                      for="zakat-disabled"
                      class="cursor-not-allowed"
                    >
                      This is a Zakat donation
                    </label>
                  </span>
                </TooltipTrigger>
                <TooltipPortal>
                  <TooltipContent
                    class="px-2 py-1 text-xs text-white bg-gray-900 rounded z-[100] max-w-[240px]"
                    :side-offset="5"
                  >
                    Not Zakat-eligible. This cause is supported through Sadaqah and general donations only.
                  </TooltipContent>
                </TooltipPortal>
              </TooltipRoot>
            </TooltipProvider>
          </div>
          <div>
            <div class="flex justify-between items-center mb-2">
              <h4
                :class="`text-sm font-medium ${
                  stripeErrorMessage ? 'text-red-500' : 'text-gray-500'
                }`"
              >
                Card Details<span class="text-red-500">*</span>
              </h4>
              <div v-if="loggedIn && isNewCard" class="flex gap-2 items-center">
                <Checkbox id="save-card" v-model:checked="saveCard" />
                <label
                  for="save-card"
                  class="text-sm font-light cursor-pointer text-dark-gray"
                >
                  Save card
                </label>
              </div>
              <TooltipProvider v-else-if="!loggedIn">
                <TooltipRoot
                  v-model:open="showSaveCardHint"
                  :delay-duration="0"
                  disable-closing-trigger
                >
                  <!-- Focusable and clickable, since phones have no hover -->
                  <TooltipTrigger as-child>
                    <span
                      tabindex="0"
                      class="flex gap-2 items-center text-sm font-light rounded cursor-not-allowed text-dark-gray"
                      @click="showSaveCardHint = true"
                    >
                      <Checkbox
                        id="save-card-guest"
                        class="pointer-events-none"
                        aria-label="Save card"
                        disabled
                      />
                      <span class="opacity-50">Save card</span>
                    </span>
                  </TooltipTrigger>
                  <TooltipPortal>
                    <TooltipContent
                      class="px-2 py-1 text-xs text-white bg-gray-900 rounded z-[100] max-w-[240px]"
                      :side-offset="5"
                    >
                      Log in to save your card
                    </TooltipContent>
                  </TooltipPortal>
                </TooltipRoot>
              </TooltipProvider>
            </div>

            <div
              v-if="savedCards.length > 0"
              class="mb-3 rounded-md border border-gray-200 divide-y divide-gray-200"
              role="radiogroup"
              aria-label="Payment method"
            >
              <label
                v-for="savedCard in savedCards"
                :key="savedCard.id"
                class="flex gap-3 items-center px-3 py-2.5 text-sm"
                :class="
                  savedCard.isExpired
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer'
                "
              >
                <input
                  v-model="selectedCard"
                  type="radio"
                  name="payment-method"
                  :value="savedCard.id"
                  :disabled="savedCard.isExpired"
                  :class="radioClass"
                />
                <span class="flex-1 text-sm">
                  {{ savedCardLabel(savedCard) }}
                </span>
                <span class="text-sm">
                  {{ savedCardExpiry(savedCard) }}
                </span>
              </label>
              <label
                class="flex gap-3 items-center px-3 py-2.5 text-sm cursor-pointer"
              >
                <input
                  v-model="selectedCard"
                  type="radio"
                  name="payment-method"
                  :value="NEW_CARD"
                  :class="radioClass"
                />
                <span class="text-sm">Use a new card</span>
              </label>
            </div>

            <div v-if="isNewCard">
              <StripeCardInput
                class="col-span-2"
                v-model:error-message="stripeErrorMessage"
                v-model:card="card"
              />
            </div>
            <p v-if="isNewCard" class="mt-2 text-sm font-medium text-red-500">
              {{ stripeErrorMessage }}
            </p>
          </div>
        </div>
        <Button
          type="submit"
          :isLoading="loading"
          :disabled="loading"
          class="mt-4 w-full"
        >
          Donate
        </Button>
      </form>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { Card, CardHeader, CardTitle, CardContent } from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { useForm } from "vee-validate"
import { toTypedSchema } from "@vee-validate/zod"
import parsePhoneNumber from "libphonenumber-js"
import * as z from "zod"
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form"

import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from "reka-ui"
import StripeCardInput from "./StripeCardInput.vue"
import type { StripeCardElement } from "@stripe/stripe-js"
// import { useStripe } from "~/composables/useStripe"
import { useToast } from "@/components/ui/toast"

type DonationDetails = {
  causeSelected: string
  donateAmount: number
  currencySelected: string
  donationFrequency: string
  isZakat?: boolean
  isZakatCompatible?: boolean
  isZakatByDefault?: boolean
  isZakatOnly?: boolean
}
const { toast } = useToast()
const { user, loggedIn } = useUserSession()

const donationDetails = defineModel<DonationDetails>("donationDetails", {
  type: Object as PropType<DonationDetails>,
  required: true,
})
const loading = defineModel("loading", {
  type: Boolean,
  default: false,
  required: true,
})
const isZakat = ref(false)
const isZakatEligible = computed(
  () => donationDetails.value?.isZakatCompatible === true
)
const isZakatOnlyCause = computed(
  () => donationDetails.value?.isZakatOnly === true
)
watch(
  () => ({
    isZakatOnly: donationDetails.value?.isZakatOnly,
    isZakatByDefault: donationDetails.value?.isZakatByDefault,
    isZakatCompatible: donationDetails.value?.isZakatCompatible,
  }),
  (flags) => {
    if (!flags.isZakatCompatible) {
      isZakat.value = false
      return
    }
    if (flags.isZakatOnly) {
      isZakat.value = true
      return
    }
    if (flags.isZakatByDefault) {
      isZakat.value = true
    }
  },
  { deep: true, immediate: true }
)
const stripe = await useStripe()
const router = useRouter()
const card = ref<StripeCardElement | null>(null)
const stripeErrorMessage = ref("")

const NEW_CARD = "new"
const { data: savedCards } = useSavedCards()
const selectedCard = ref(NEW_CARD)
const isNewCard = computed(() => selectedCard.value === NEW_CARD)
const saveCard = ref(false)
const showSaveCardHint = ref(false)
const zakatBoxClass =
  "flex gap-3 items-center px-3 py-3 w-full text-base font-medium rounded-md border border-primary text-gray-900"

// A plain ring that fills in when selected, in place of the browser's own radio
const radioClass =
  "appearance-none shrink-0 w-4 h-4 m-0 rounded-full border border-solid border-gray-300 bg-white checked:bg-white checked:bg-none checked:border-[5px] checked:border-primary focus:ring-0 focus:ring-offset-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"

watch(isNewCard, () => {
  // The card field is created again each time it is shown
  card.value = null
  stripeErrorMessage.value = ""
})
watch(
  savedCards,
  (cards) => {
    selectedCard.value = cards.find((c) => !c.isExpired)?.id ?? NEW_CARD
  },
  { immediate: true }
)
// const isFormValid = computed(() => {
//   if (Object.keys(form.errors).length > 0 || stripeErrorMessage.value) {
//     return false
//   }
//   return true
// })

const formSchema = toTypedSchema(
  z.object({
    firstName: z.string().min(1, {
      message: "First name must be at least 1 characters long",
    }),
    lastName: z.string().min(1, {
      message: "Last name must be at least 1 characters long",
    }),
    email: z.string().email("Invalid email address"),
    phoneNumber: z
      .string()
      .refine(
        (value) => {
          return parsePhoneNumber(value)?.isValid() ?? false
        },
        {
          message: "Please enter a valid phone number",
        }
      )
      .optional(),
  })
)

const form = useForm({
  validationSchema: formSchema,
})

const handleSubmit = form.handleSubmit(async (values: Record<string, any>) => {
  try {
    loading.value = true

    const { currencySelected, donationFrequency, donateAmount, causeSelected } =
      donationDetails.value

    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      // cardNumber,
      // cvc,
      // expiryDate,
    } = values
    const fullName = `${firstName} ${lastName}`

    if (!stripe) {
      throw new Error("Stripe is not initialized")
    }

    const shouldSaveCard =
      loggedIn.value && isNewCard.value && saveCard.value === true

    let paymentMethodId = selectedCard.value
    if (isNewCard.value) {
      if (!card.value) {
        throw new Error("Invalid card details")
      }

      const { paymentMethod, error } = await stripe.createPaymentMethod({
        type: "card",
        card: card.value,
        billing_details: {
          name: fullName,
          email: email,
          phone: phoneNumber,
        },
        // Marks the card as one the donor agreed to see again.
        // Supported by Stripe, but missing from the stripe-js v4 types.
        ...({
          allow_redisplay: shouldSaveCard ? "always" : "limited",
        } as object),
      })

      if (error) {
        throw new Error(error.message)
      }
      paymentMethodId = paymentMethod.id
    }

    // Send to serverless function
    const response = await fetch("/api/process-donation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // paymentMethodId: paymentMethod.id,
        // amount: donateAmount.value * 100, // Convert to cents
        // email: email,
        // name: fullName,
        // phone: phoneNumber,
        // currency: currencySelected.value,
        paymentMethodId,
        saveCard: shouldSaveCard,
        amount: donateAmount * 100, // 50.00 USD in cents
        email: email,
        name: fullName,
        phone: phoneNumber,
        currency: currencySelected,
        donationType: donationFrequency,
        causeId: causeSelected,
        isZakat: isZakatOnlyCause.value ? true : isZakat.value === true,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json() // Parse the JSON response
      throw new Error(errorData.message || "Something went wrong")
    }

    const result = await response.json()

    const { clientSecret, paymentIntentId, subscriptionId } = result

    // Handle the payment confirmation based on donation type
    if (donationFrequency === "monthly") {
      // Handle subscription confirmation
      const res = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethodId,
      })

      if (res.error) {
        throw new Error(res.error.message)
      }

      router.push({
        path: "/checkout/status",
        query: {
          id: subscriptionId,
        },
      })

      return
    } else {
      // Handle one-time payment confirmation
      // Redirect to Stripe Checkout for one-time payment

      const res = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethodId,
      })

      if (res.error) {
        throw new Error(res.error.message)
      }

      router.push({
        path: "/checkout/status",
        query: {
          id: paymentIntentId,
        },
      })
    }
  } catch (err: any) {
    console.log(err)
    loading.value = false

    toast({
      title: "Error processing payment",
      description: err,
      variant: "destructive",
    })
  }
})

// const onDateInput = (event: Event) => {
//   const input = event.target as HTMLInputElement
//   let value = input.value.replace(/\D/g, "")

//   if (value.length > 2) {
//     value = value.slice(0, 2) + "/" + value.slice(2, 4)
//   }

//   input.value = value
// }

// const onCvcInput = (event: Event) => {
//   const input = event.target as HTMLInputElement
//   let value = input.value.replace(/\D/g, "")
//   input.value = value

//   if (value.length > 3) {
//     input.value = value.slice(0, 3)
//   }
// }
</script>
