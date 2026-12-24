<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-lg font-medium">Payment methods</h2>
      <p class="text-sm text-muted-foreground">
        Cards you saved while donating. Stripe stores the card details, not
        An-Nadaa.
      </p>
    </div>

    <Skeleton v-if="pending" class="w-full max-w-lg h-16" />
    <p v-else-if="error" class="text-sm text-red-600">
      We couldn't load your saved cards. Please refresh the page.
    </p>
    <p v-else-if="cards.length === 0" class="text-sm">
      You have no saved cards. To add one, tick "Save card" when you
      donate.
    </p>
    <ul v-else class="max-w-lg rounded-lg border divide-y">
      <li
        v-for="card in cards"
        :key="card.id"
        class="flex gap-4 items-center p-4"
      >
        <Icon
          name="lucide:credit-card"
          class="w-5 h-5 text-muted-foreground shrink-0"
        />
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium">{{ savedCardLabel(card) }}</p>
          <p
            class="text-xs"
            :class="card.isExpired ? 'text-red-600' : 'text-muted-foreground'"
          >
            {{ savedCardExpiry(card) }}
          </p>
          <p v-if="card.usedForMonthly" class="text-xs text-muted-foreground">
            Pays for a monthly donation. Cancel that donation to remove this
            card.
          </p>
        </div>
        <Button
          v-if="!card.usedForMonthly"
          variant="outline"
          size="sm"
          :aria-label="`Remove ${savedCardLabel(card)}`"
          @click="cardToRemove = card"
        >
          Remove
        </Button>
      </li>
    </ul>

    <Dialog
      :open="cardToRemove !== null"
      @update:open="(open) => !open && (cardToRemove = null)"
    >
      <DialogContent class="sm:max-w-[425px] max-w-11/12 rounded-lg">
        <DialogHeader>
          <DialogTitle>Remove card</DialogTitle>
          <DialogDescription v-if="cardToRemove">
            Remove {{ savedCardLabel(cardToRemove) }} from your account? You can
            save it again the next time you donate.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter class="gap-2">
          <Button
            variant="outline"
            :disabled="isRemoving"
            @click="cardToRemove = null"
          >
            Keep card
          </Button>
          <Button
            variant="destructive"
            :is-loading="isRemoving"
            @click="removeCard"
          >
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/toast"
import type { SavedCard } from "@@/server/utils/savedCards"

const { toast } = useToast()
const { data: cards, pending, error, refresh } = useSavedCards()
const cardToRemove = ref<SavedCard | null>(null)
const isRemoving = ref(false)

async function removeCard() {
  if (!cardToRemove.value) return
  isRemoving.value = true
  try {
    await $fetch(`/api/dashboard/payment-methods/${cardToRemove.value.id}`, {
      method: "DELETE",
    })
    toast({ title: "Card removed", variant: "success" })
  } catch (err: any) {
    toast({
      title: "Error removing card",
      description: err?.statusMessage || "Please try again",
      variant: "destructive",
    })
  } finally {
    cardToRemove.value = null
    isRemoving.value = false
    await refresh()
  }
}
</script>
