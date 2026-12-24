<template>
  <div class="space-y-6 max-w-full">
    <!-- Header Section -->
    <div
      class="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-start"
    >
      <div>
        <h1 class="text-xl font-light text-gray-500">Total Donations</h1>
        <Skeleton v-if="loadingDonationStats" class="w-24 h-12"></Skeleton>
        <p v-else class="mt-2 text-3xl font-medium sm:text-4xl">
          {{ formatCurrency(donationStats?.totalAmountUSD ?? 0) }}
        </p>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row">
        <!-- <Button variant="outline" class="w-full sm:w-auto"
          <Icon name="lucide:download" class="mr-2 w-4 h-4" />
          Export Donations
        </Button> -->
        <NuxtLink :to="$localePath('/causes')">
          <Button class="w-full sm:w-auto">Browse Causes</Button>
        </NuxtLink>
      </div>
    </div>

    <Tabs v-model="timeframe" default-value="30days" class="sm:w-auto">
      <TabsList class="grid grid-cols-4 w-full sm:w-auto sm:inline-flex">
        <TabsTrigger value="12months" class="text-xs sm:text-sm">
          12 months
        </TabsTrigger>
        <TabsTrigger value="30days" class="text-xs sm:text-sm">
          30 days
        </TabsTrigger>
        <TabsTrigger value="7days" class="text-xs sm:text-sm">
          7 days
        </TabsTrigger>
      </TabsList>
    </Tabs>
    
    <DonationsChart :donations="chartDonations" :timeframe="timeframe" />

    <!-- Donation History Section -->
    <div class="space-y-4">
      <div class="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div class="order-2 lg:order-1 lg:col-span-5">
        <div class="flex justify-between items-center mb-2">
          <h4 class="font-normal">Donation history</h4>
          <div class="flex gap-2">
            <Popover v-model:open="listDatePickerOpen" @update:open="onListDatePickerOpenChange">
              <PopoverTrigger as-child>
                <Button variant="outline">
                  <Icon name="lucide:calendar" class="mr-1 w-4 h-4" />
                  {{ listDateRange?.start && listDateRange?.end
                    ? `${listDateRange.start.day.toString().padStart(2, '0')}/${listDateRange.start.month.toString().padStart(2, '0')}/${listDateRange.start.year.toString()} to ${listDateRange.end.day.toString().padStart(2, '0')}/${listDateRange.end.month.toString().padStart(2, '0')}/${listDateRange.end.year.toString()}`
                    : "Select dates" }}
                </Button>
              </PopoverTrigger>
              <PopoverContent class="p-0 w-auto" align="start">
                <RangeCalendar
                  v-model="dateRangePicker"
                  class="rounded-md border shadow-sm"
                  :number-of-months="2"
                  disable-days-outside-current-view
                />
                <div class="flex gap-2 justify-end p-3 border-t">
                  <Button
                    v-if="listDateRange"
                    variant="outline"
                    size="sm"
                    @click="clearListDateRange"
                  >
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    @click="applyListDateRange"
                  >
                    Apply
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div class="max-w-full">
          <!-- Table -->
          <div
            v-if="
              !loadingDonations &&
              donations?.data?.length &&
              donations?.data?.length > 0
            "
            class="overflow-x-scroll"
          >
            <Table class="border-b-[0.1px] border-gray-100">
              <TableHeader>
                <TableRow class="[&>th]:text-sm [&>th]:font-medium">
                  <TableHead class="min-w-[200px]">Cause</TableHead>
                  <TableHead class="min-w-[50px]">Amount</TableHead>
                  <TableHead class="min-w-[150px]">Cause progress</TableHead>
                  <TableHead class="min-w-[120px]">Date</TableHead>
                  <TableHead class="min-w-[120px]">Payment Status</TableHead>
                  <TableHead class="min-w-[120px]">Subscription Status</TableHead>
                  <TableHead class="min-w-[120px]">Payment method</TableHead>
                  <TableHead class="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="donation in donations?.data"
                  :key="donation.id"
                  class="transition-colors cursor-pointer hover:bg-muted/50"
                  @click="openDonationDrawer(donation as DonationRow)"
                >
                  <TableCell>
                    <div class="flex gap-2 items-center">
                      <p
                        v-if="
                          !donation.causeTitle || donation.causeTitle === ''
                        "
                        class="font-light"
                      >
                        General Donation
                      </p>
                      <NuxtLink
                        v-else-if="donation.cause"
                        :to="`/causes/${donation.cause?.documentId}`"
                        class="font-light hover:underline text-primary"
                        @click.stop
                      >
                        {{ donation.cause?.title }}
                      </NuxtLink>
                      <p v-else class="font-light">
                        {{ donation.causeTitle }}
                      </p>
                      <TooltipProvider v-if="donation.donationType === 'monthly'">
                        <TooltipRoot :delay-duration="0">
                          <TooltipTrigger as-child>
                            <Badge class="text-[10px] w-fit cursor-default">
                              <Icon name="lucide:repeat" class="w-2 h-2" />
                            </Badge>
                          </TooltipTrigger>
                          <TooltipPortal>
                            <TooltipContent
                              class="px-2 py-1 text-xs text-white whitespace-nowrap bg-gray-900 rounded z-[100]"
                              :side-offset="5"
                            >
                              Monthly donation
                            </TooltipContent>
                          </TooltipPortal>
                        </TooltipRoot>
                      </TooltipProvider>
                      <TooltipProvider v-if="donation.isZakat">
                        <TooltipRoot :delay-duration="0">
                          <TooltipTrigger as-child>
                            <Badge
                              class="text-[10px] w-fit cursor-default bg-green-600 hover:bg-green-600 text-white border-0"
                            >
                              <Icon name="lucide:hand-coins" class="w-2 h-2" />
                            </Badge>
                          </TooltipTrigger>
                          <TooltipPortal>
                            <TooltipContent
                              class="px-2 py-1 text-xs text-white whitespace-nowrap bg-gray-900 rounded z-[100]"
                              :side-offset="5"
                            >
                              Zakat donation
                            </TooltipContent>
                          </TooltipPortal>
                        </TooltipRoot>
                      </TooltipProvider>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span class="font-light text-gray-500">
                      {{
                        formatCurrency(
                          donation.amount as number,
                          (donation.currency as string).toUpperCase()
                        )
                      }}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div
                      v-if="donation.cause?.causeType === 'campaign' && donation.cause?.isActive"
                      class="flex gap-3 items-center"
                    >
                      <Progress
                        class="[&>div]:bg-primary h-2"
                        :model-value="
                          Math.max(
                            (() => {
                              const percent = Math.round(
                                (parseFloat(donation.cause?.raisedAmount) /
                                  parseFloat(
                                    donation.cause?.goalDetails[0].goalAmount
                                  )) *
                                  100
                              )
                              return isNaN(percent) ? 0 : percent
                            })(),
                            3
                          )
                        "
                      />
                      <p>
                        {{
                          (() => {
                            const numerator = parseFloat(donation.cause?.raisedAmount)
                            const denominator = parseFloat(donation.cause?.goalDetails[0].goalAmount)
                            let percent = Math.round((numerator / denominator) * 100)
                            if (isNaN(percent)) percent = 0
                            return Math.min(percent, 100)
                          })()
                        }}%
                      </p>
                    </div>
                    <Badge
                      v-else-if="donation.cause || (donation.causeTitle && !donation.cause)"
                      :variant="
                        donation.cause?.isActive
                          ? 'campaign-ongoing'
                          : 'secondary'
                      "
                      class="px-2"
                      showCircle
                    >
                      {{ donation.cause?.isActive ? "Ongoing" : "Closed" }}
                    </Badge>
                    <span v-else class="font-light text-gray-200">–</span>

                  </TableCell>
                  <TableCell>
                    <span class="font-light text-gray-500">{{
                      formatDate(donation.createdAt as string)
                    }}</span>
                  </TableCell>
                  <TableCell>
                    <Badge :variant="donationStatusDisplay(donation.donationStatus).variant" class="px-2 whitespace-nowrap" showCircle>
                      {{ donationStatusDisplay(donation.donationStatus).label }}
                    </Badge>
                  </TableCell>
                                    <TableCell>
                    <template v-if="donation.donationType !== 'monthly'">
                      <span class="font-light text-gray-200">–</span>
                    </template>
                    <template v-else-if="loadingSubscriptionStatuses">
                      <Skeleton class="w-16 h-5" />
                    </template>
                    <template v-else>
                      <Badge
                        :variant="subscriptionDisplay(donation.sourceTransactionId).variant"
                        class="px-2 whitespace-nowrap"
                      >
                        {{ subscriptionDisplay(donation.sourceTransactionId).label }}
                      </Badge>
                    </template>
                  </TableCell>
                  <TableCell>
                    <!-- Todo: Change this for other payment methods -->
                    <span class="font-light">{{
                      (donation.source as string).charAt(0).toUpperCase() +
                      (donation.source as string).slice(1)
                    }}</span>
                  </TableCell>
                  <TableCell @click.stop>
                    <DropdownMenu>
                      <DropdownMenuTrigger as-child>
                        <Button
                          variant="ghost"
                          size="icon"
                          class="w-8 h-8"
                        >
                          <Icon name="lucide:ellipsis-vertical" class="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" class="w-48">
                        <DropdownMenuItem @select="() => openDonationDrawer(donation as DonationRow)">
                          <Icon name="lucide:file-text" class="w-4 h-4" /> View Donation
                        </DropdownMenuItem>
                        <a v-if="donation.invoiceUrl" :href="donation.invoiceUrl" target="_blank" rel="noopener noreferrer">
                          <DropdownMenuItem>
                            <Icon name="lucide:external-link" class="w-4 h-4" /> View Receipt
                          </DropdownMenuItem>
                        </a>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <div
            v-else-if="
              !loadingDonations &&
              donations?.data?.length === 0
            "
          >
            <div
              class="flex flex-col justify-center items-center py-8 space-y-4"
            >
              <!-- Empty State Illustration -->
              <img src="/img/designing-a-website.png" class="w-32 h-32" />
              <div class="space-y-2 text-center">
                <template v-if="!listDateRange">
                  <p class="text-base font-medium">
                    You haven't made donation yet
                  </p>
                  <p class="text-sm text-gray-500">Come back later</p>
                </template>
                <template v-else>
                  <p class="text-base font-medium">
                    No donations found
                  </p>
                  <p class="text-sm text-gray-500">Make sure to donate frequently :)</p>
                </template>
              </div>
              <NuxtLink :to="$localePath('/causes')">
                <Button class="mt-4">Donate now</Button>
              </NuxtLink>
            </div>
          </div>

          <!-- Pagination -->
          <div
            v-if="
              donations?.meta?.pagination &&
              donations.meta.pagination.pageCount > 0 &&
              !loadingDonations
            "
            class="flex justify-between items-center mt-4 w-full"
          >
            <!-- Previous Button -->
            <button
              :disabled="!canGoToPrevious"
              :class="[
                'flex gap-2 items-center text-sm',
                canGoToPrevious
                  ? 'text-gray-500 cursor-pointer hover:underline hover:text-gray-700'
                  : 'text-gray-300 cursor-not-allowed',
              ]"
              @click="goToPreviousPage"
            >
              <Icon name="lucide:arrow-left" class="w-4 h-4" />
              <span class="hidden sm:inline">Previous</span>
            </button>

            <!-- Desktop: Page Numbers -->
            <div class="hidden gap-1 items-center md:flex">
              <template v-for="pageNum in visiblePages" :key="pageNum">
                <button
                  v-if="pageNum !== 'ellipsis'"
                  :class="[
                    'px-3 py-1.5 text-sm rounded-md transition-colors',
                    pageNum === currentPage
                      ? 'bg-gray-200 text-gray-800 font-medium shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100',
                  ]"
                  @click="goToPage(pageNum as number)"
                >
                  {{ pageNum }}
                </button>
                <span v-else class="px-2 text-gray-500">...</span>
              </template>
            </div>

            <!-- Mobile: Page Input -->
            <div class="flex gap-2 items-center md:hidden">
              <span class="text-sm text-gray-500">Page</span>
              <input
                v-model.number="pageInput"
                type="number"
                :min="1"
                :max="totalPages"
                class="px-2 py-1 w-12 text-sm text-center rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent no-spinner"
                @keyup.enter="goToPageFromInput"
                @blur="goToPageFromInput"
                style="appearance: textfield; -moz-appearance: textfield"
              />
              <span class="text-sm text-gray-500">of {{ totalPages }}</span>
            </div>

            <!-- Next Button -->
            <button
              :disabled="!canGoToNext"
              :class="[
                'flex gap-2 items-center text-sm',
                canGoToNext
                  ? 'text-gray-500 cursor-pointer hover:underline hover:text-gray-700'
                  : 'text-gray-300 cursor-not-allowed',
              ]"
              @click="goToNextPage"
            >
              <span class="hidden sm:inline">Next</span>
              <Icon name="lucide:arrow-right" class="w-4 h-4" />
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>

    <DashboardDonationDetailsDrawer
      v-model:open="donationDrawerOpen"
      :selected-donation="selectedDonation"
      :monthly-donations="monthlyDonations ?? null"
      @subscription-updated="onSubscriptionUpdated"
    />
  </div>
</template>

<script setup lang="ts">
import type { DateRange } from "reka-ui"
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from "reka-ui"
import { getLocalTimeZone, today } from "@internationalized/date"
import { computed, ref, watch } from "vue"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { StripeTransactionMetadata } from "@@/server/api/process-donation.post"
import type Stripe from "stripe"
import type { SubscriptionDisplayStatus } from "@@/server/api/dashboard/subscription-statuses.post"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RangeCalendar } from "@/components/ui/range-calendar"
import type { APIResponseCollection } from "@@/types/strapi/types"
import type {
  ApiCauseCause,
  ApiDonationDonation,
} from "@@/types/strapi/contentTypes"
definePageMeta({
  layout: "dashboard",
})

const { formatCurrency } = useMoneyFormat()
const { formatDayMonthYear } = useDateFormatter()

// Pagination
const pageSize = ref(20)
const currentPage = ref(1)

// List date filter (donation history table)
const listDatePickerOpen = ref(false)
const listDateRange = ref<DateRange | null>(null)
const defaultPickerRange = (): DateRange => {
  const t = today(getLocalTimeZone())
  return { start: t.subtract({ days: 30 }), end: t } as DateRange
}
const dateRangePicker = ref<DateRange>(defaultPickerRange())

function onListDatePickerOpenChange(open: boolean) {
  if (open) {
    if (listDateRange.value?.start != null && listDateRange.value?.end != null) {
      dateRangePicker.value = {
        start: listDateRange.value.start,
        end: listDateRange.value.end,
      } as DateRange
    } else {
      dateRangePicker.value = defaultPickerRange()
    }
  }
}

function applyListDateRange() {
  if (dateRangePicker.value?.start && dateRangePicker.value?.end) {
    listDateRange.value = {
      start: dateRangePicker.value.start,
      end: dateRangePicker.value.end,
    } as DateRange
    currentPage.value = 1
    refreshDonations()
  }
  listDatePickerOpen.value = false
}

function clearListDateRange() {
  listDateRange.value = null
  listDatePickerOpen.value = false
  currentPage.value = 1
  refreshDonations()
}

const timeframeAlts = {
  "12months": "12 months",
  "30days": "30 days",
  "7days": "7 days",
}
const timeframe = ref("12months")

// Window: from now back by the selected duration (UTC)
const dateWindow = computed(() => {
  const end = new Date()
  const start = new Date(end)
  switch (timeframe.value) {
    case "7days":
      start.setUTCDate(start.getUTCDate() - 7)
      break
    case "30days":
      start.setUTCDate(start.getUTCDate() - 30)
      break
    case "12months":
      start.setUTCMonth(start.getUTCMonth() - 12)
      break
    default:
      start.setUTCDate(start.getUTCDate() - 30)
  }
  return {
    windowStart: start.toISOString(),
    windowEnd: end.toISOString(),
  }
})

const {
  data: donations,
  pending: loadingDonations,
  error,
  refresh: refreshDonations,
} = await useAsyncData<
  APIResponseCollection<"api::donation.donation"> & {
    data: (ApiDonationDonation & { cause: any | null })[]
  }
>(
  () =>
    `donations-list-${currentPage.value}-${pageSize.value}-${
      listDateRange.value?.start && listDateRange.value?.end
        ? `${listDateRange.value.start.toString()}-${listDateRange.value.end.toString()}`
        : "all"
    }`,
  () => {
    const query: Record<string, number | string> = {
      page: currentPage.value,
      pageSize: pageSize.value,
    }
    if (listDateRange.value?.start && listDateRange.value?.end) {
      const start = listDateRange.value.start
      const end = listDateRange.value.end
      // Treat calendar dates as local: start of start day and end of end day, then to UTC ISO for backend
      const startLocal = new Date(start.year, start.month - 1, start.day, 0, 0, 0, 0)
      const endLocal = new Date(end.year, end.month - 1, end.day, 23, 59, 59, 999)
      query.startDate = startLocal.toISOString()
      query.endDate = endLocal.toISOString()
    }
    return $fetch("/api/dashboard/donations", {
      method: "GET",
      query,
      headers: {
        "Content-Type": "application/json",
      },
    }).then((res) => {
      return res.data as any
    })
  },
  {
    lazy: true,
    server: false,
  }
)

const monthlySourceTransactionIds = computed(() => {
  const list = donations.value?.data ?? []
  return list
    .filter(
      (d: { donationType?: string; sourceTransactionId?: string }) =>
        d.donationType === "monthly" && d.sourceTransactionId
    )
    .map((d: { sourceTransactionId?: string }) => d.sourceTransactionId as string)
})

const {
  data: subscriptionStatusesData,
  pending: loadingSubscriptionStatuses,
  refresh: refreshSubscriptionStatuses,
} = await useAsyncData<{ statuses: Record<string, SubscriptionDisplayStatus> }>(
  () =>
    `subscription-statuses-${[...monthlySourceTransactionIds.value].sort().join(",")}`,
  async () => {
    const ids = monthlySourceTransactionIds.value
    if (ids.length === 0) return { statuses: {} }
    return $fetch("/api/dashboard/subscription-statuses", {
      method: "POST",
      body: { sourceTransactionIds: ids },
    })
  },
  { lazy: true, server: false }
)

const subscriptionStatuses = computed(
  () => subscriptionStatusesData.value?.statuses ?? {}
)

const SUBSCRIPTION_DISPLAY = {
  active: { label: "Active", variant: "payment-success" },
  paused: { label: "Paused", variant: "payment-pending" },
  overdue: { label: "Payment overdue", variant: "payment-failed" },
  incomplete: { label: "Not started", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "secondary" },
} as const

function subscriptionDisplay(sourceTransactionId = "") {
  return SUBSCRIPTION_DISPLAY[
    subscriptionStatuses.value[sourceTransactionId] ?? "cancelled"
  ]
}

const {
  data: chartDonationsData,
  refresh: refreshChartDonations,
} = await useAsyncData<
  APIResponseCollection<"api::donation.donation"> & {
    data: (ApiDonationDonation & { cause: any | null })[]
  }
>(
  () => `donations-chart-${timeframe.value}`,
  () => {
    const { windowStart, windowEnd } = dateWindow.value
    return $fetch("/api/dashboard/donations", {
      method: "GET",
      query: {
        page: 1,
        pageSize: 1000,
        startDate: windowStart,
        endDate: windowEnd,
      },
      headers: {
        "Content-Type": "application/json",
      },
    }).then((res) => {
      return res.data as any
    })
  },
  {
    lazy: true,
    server: false,
  }
)

watch([currentPage, pageSize], () => {
  refreshDonations()
})

watch(timeframe, () => {
  refreshChartDonations()
  refreshDonationStats()
})

const {
  data: monthlyDonations,
  pending: loadingMonthlyDonations,
  refresh: refreshMonthlyDonations,
} = await useAsyncData(
  "monthly-subscriptions-" + Date.now(),
  (): Promise<{
    data: (Stripe.Subscription & {
      metadata: StripeTransactionMetadata
    })[]
    success: boolean
  }> => {
    return $fetch("/api/dashboard/monthly-donations", {
      method: "GET",
    })
  },
  {
    lazy: true,
    server: false,
  }
)

const { data: donationStats, pending: loadingDonationStats, refresh: refreshDonationStats } =
  await useAsyncData(
    () => `donation-stats-${timeframe.value}`,
    () => {
      const { windowStart, windowEnd } = dateWindow.value
      return $fetch("/api/dashboard/donation-stats", {
        method: "GET",
        query: {
          startDate: windowStart,
          endDate: windowEnd,
        },
        headers: {
          "Content-Type": "application/json",
        },
      })
    },
    {
      lazy: true,
      server: false,
    }
  )

// Chart data: build { [isoDatetime]: { amount, currency, amountUSD? } } for DonationsChart.
// Add sentinel entries at window start and end (0 value) so the chart always shows the full window.
const chartDonations = computed(() => {
  const { windowStart, windowEnd } = dateWindow.value
  const record: Record<string, { amount: number; currency: string; amountUSD?: number }> = {}

  if (chartDonationsData.value?.data) {
    const list = chartDonationsData.value.data
    list.filter(isReceivedDonation).forEach((donation: any, i: number) => {
      const { amount, amountUSD } = receivedAmounts(donation)
      const key = donation.createdAt ? `${donation.createdAt}_${i}` : `unknown_${i}`
      record[key] = {
        amount,
        currency: (donation.currency as string) ?? "USD",
        amountUSD: donation.amountUSD != null ? amountUSD : undefined,
      }
    })
  }

  record[`${windowStart}_start`] = { amount: 0, currency: "USD" }
  record[`${windowEnd}_end`] = { amount: 0, currency: "USD" }
  return record
})

// Helpers
function formatDate(date: any) {
  return formatDayMonthYear(date, "MMMM D, YYYY")
}

function formatDateWithTime(date: string | Date | number | undefined | null) {
  if (date == null) return ""
  const dateTimeStr = toValue(formatDayMonthYear(date, "MMM D, YYYY [at] HH:mm"))
  const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" }).formatToParts(new Date(date as string | Date | number))
  const tzPart = parts.find((p) => p.type === "timeZoneName")
  const tzName = tzPart?.value ?? ""
  return tzName ? `${dateTimeStr} ${tzName}` : dateTimeStr
}

const datePickerOpen = ref(false)

// Pagination computed properties
const totalPages = computed(() => {
  return donations.value?.meta?.pagination?.pageCount ?? 0
})

const canGoToPrevious = computed(() => {
  return currentPage.value > 1
})

const canGoToNext = computed(() => {
  return currentPage.value < totalPages.value
})

// Page input for mobile
const pageInput = ref(1)

// Watch currentPage to update pageInput
watch(
  currentPage,
  (newPage) => {
    pageInput.value = newPage
  },
  { immediate: true }
)

// Generate visible page numbers
const visiblePages = computed(() => {
  const pages: (number | "ellipsis")[] = []
  const total = totalPages.value
  const current = currentPage.value

  if (total <= 7) {
    // Show all pages if 7 or fewer
    for (let i = 1; i <= total; i++) {
      pages.push(i)
    }
  } else {
    // Always show first 3 pages
    pages.push(1, 2, 3)

    if (current <= 4) {
      // Current page is in first 3 or page 4
      if (current === 4) {
        pages.push(4, "ellipsis")
      } else {
        pages.push("ellipsis")
      }
    } else if (current >= total - 2) {
      // Current page is in last 3
      pages.push("ellipsis")
    } else {
      // Current page is in the middle (5 to total-3)
      pages.push("ellipsis", current, "ellipsis")
    }

    // Always show last 3 pages
    pages.push(total - 2, total - 1, total)
  }

  return pages
})

// Pagination functions
function goToPage(page: number) {
  if (page >= 1 && page <= totalPages.value && page !== currentPage.value) {
    currentPage.value = page
  }
}

function goToPreviousPage() {
  if (canGoToPrevious.value) {
    currentPage.value = currentPage.value - 1
  }
}

function goToNextPage() {
  if (canGoToNext.value) {
    currentPage.value = currentPage.value + 1
  }
}

function goToPageFromInput() {
  const page = Number(pageInput.value)
  if (page >= 1 && page <= totalPages.value) {
    goToPage(page)
  } else {
    // Reset to current page if invalid
    pageInput.value = currentPage.value
  }
}

// Donation details drawer (right-side)
const donationDrawerOpen = ref(false)
/** Donation row as returned by the API (document shape with populated cause) */
type DonationRow = {
  id?: number
  documentId?: string
  amount: number
  currency: string
  amountUSD?: number
  cause: any | null
  causeTitle?: string
  createdAt: string
  donationStatus: string
  invoiceUrl?: string | null
  source?: string
  donationType?: string
  [key: string]: unknown
}
const selectedDonation = ref<DonationRow | null>(null)
function openDonationDrawer(donation: DonationRow) {
  selectedDonation.value = donation
  donationDrawerOpen.value = true
}

async function onSubscriptionUpdated() {
  await refreshMonthlyDonations()
  await refreshDonations()
  await refreshSubscriptionStatuses()
}
</script>

<style>
input.no-spinner::-webkit-outer-spin-button,
input.no-spinner::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input.no-spinner {
  -moz-appearance: textfield;
}
</style>
