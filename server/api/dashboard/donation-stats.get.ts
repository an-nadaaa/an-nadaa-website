import { APIResponseCollection } from "../../../types/strapi/types"
import { ApiDonationDonation } from "../../../types/strapi/contentTypes"
import qs from "qs"
import { z } from "zod"
import monthlyDonationsGet from "./monthly-donations.get"

const donationStatsQuerySchema = z.object({
  // Example query parameters: e.g. timeframe, projectId (adjust as needed)
  // You can add more parameters as required for stats endpoints
  // timeframe: z.string().optional(),
  // projectId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  currency: z.string().optional(),
  source: z.string().optional(),
  donationStatus: z.string().optional(),
  causeId: z.string().optional(),
  campaignId: z.string().optional(),
  campaignProgress: z.number().optional(),
})

type Slice = {
  totalAmountUSD: number
  totalAmountMYR: number
  donationCount: number
}

/** Adds one donation to its slices, sharing the amount equally between them. */
function addToSlices<T extends object>(
  slices: Map<string, T & Slice>,
  labels: { key: string; label: T }[],
  amountUSD: number,
  amountMYR: number
) {
  for (const { key, label } of labels) {
    const slice = slices.get(key) ?? {
      ...label,
      totalAmountUSD: 0,
      totalAmountMYR: 0,
      donationCount: 0,
    }
    slice.totalAmountUSD += amountUSD / labels.length
    slice.totalAmountMYR += amountMYR / labels.length
    slice.donationCount += 1
    slices.set(key, slice)
  }
}

/** One label per distinct key, or the fallback when there are none. */
function uniqueLabels<T>(
  labels: { key: string; label: T }[],
  fallback: { key: string; label: T }
) {
  const unique = [...new Map(labels.map((l) => [l.key, l])).values()]
  return unique.length > 0 ? unique : [fallback]
}

// Every received donation lands in the breakdowns exactly once, so the slices
// of each breakdown always add up to the total.
const calculateStats = (
  donations: any[],
  conversionRates: { [key: string]: number }
) => {
  const categories = new Map<
    string,
    {
      categoryId: number
      categoryDocumentId: string
      categoryTitle: string
    } & Slice
  >()
  const countries = new Map<
    string,
    { countryCode: string; countryName: string } & Slice
  >()
  const received = donations.filter(isReceivedDonation)
  let totalAmountUSD = 0
  let totalAmountMYR = 0

  for (const donation of received) {
    const { amount, amountUSD } = receivedAmounts(donation)
    // Use the original amount for MYR donations, otherwise convert from USD
    const amountMYR =
      donation.currency?.toLowerCase() === "myr"
        ? amount
        : amountUSD * (conversionRates["MYR"] ?? 0)
    totalAmountUSD += amountUSD
    totalAmountMYR += amountMYR

    const isGeneral = !donation.cause && !donation.causeTitle
    addToSlices(
      categories,
      uniqueLabels(
        (donation.cause?.categories ?? []).map((category: any) => ({
          key: `${category.id}`,
          label: {
            categoryId: category.id,
            categoryDocumentId: category.documentId,
            categoryTitle: category.title,
          },
        })),
        {
          key: isGeneral ? "general" : "uncategorised",
          label: {
            categoryId: 0,
            categoryDocumentId: "",
            categoryTitle: isGeneral ? "General donation" : "Uncategorised",
          },
        }
      ),
      amountUSD,
      amountMYR
    )
    addToSlices(
      countries,
      uniqueLabels(
        (donation.cause?.locations ?? []).map((location: any) => ({
          key: location.countryCode || location.countryName,
          label: {
            countryCode: location.countryCode,
            countryName: location.countryName,
          },
        })),
        {
          key: isGeneral ? "general" : "unspecified",
          label: {
            countryCode: "",
            countryName: isGeneral ? "General donation" : "No location",
          },
        }
      ),
      amountUSD,
      amountMYR
    )
  }

  return {
    totalDonations: received.length,
    totalAmountUSD,
    totalAmountMYR,
    byCategory: Array.from(categories.values()),
    byCountry: Array.from(countries.values()),
  }
}

export default defineEventHandler(async (event: any) => {
  const { user } = await requireUserSession(event)
  // const queryParams = getQuery(event)
  const q = await getValidatedQuery(event, donationStatsQuerySchema.parse)

  // Calculate date ranges
  const now = new Date()
  const startDate = q.startDate ? new Date(q.startDate) : null
  const endDate = q.endDate ? new Date(q.endDate) : now

  // Determine if we need to fetch previous period stats
  // Only fetch previous period if startDate is provided but endDate is not
  const shouldFetchPreviousPeriod = !!q.startDate && !q.endDate

  let previousPeriodStartDate: Date | null = null
  if (shouldFetchPreviousPeriod && startDate) {
    // Calculate the time difference from now to startDate
    const timeDiff = now.getTime() - startDate.getTime()
    // Previous period starts at (now - 2 * timeDiff) and ends at startDate
    previousPeriodStartDate = new Date(now.getTime() - 2 * timeDiff)
  }

  const baseQuery = {
    populate: {
      cause: {
        populate: "*",
      },
    },
    filters: {
      users_permissions_user: {
        documentId: {
          $eq: user.user.documentId,
        },
      },
      createdAt:
        q.startDate || q.endDate
          ? {
              $gte: q.startDate
                ? new Date(q.startDate).toISOString()
                : undefined,
              $lte: q.endDate ? new Date(q.endDate).toISOString() : undefined,
            }
          : undefined,
    },
  }

  const pageSize = 100
  const allDonations: ApiDonationDonation[] = []
  let page = 1
  let pageCount = 1

  do {
    const query = {
      ...baseQuery,
      pagination: { page, pageSize },
    }
    const res = await fetch(
      `${useRuntimeConfig().public.STRAPI_API}/donations?${qs.stringify(query)}`,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useRuntimeConfig().STRAPI_API_KEY_BACKEND}`,
        },
      }
    )
    if (!res.ok) {
      throw createError({
        statusCode: res.status,
        statusMessage: res.statusText,
      })
    }
    const json = (await res.json()) as APIResponseCollection<"api::donation.donation"> & {
      data: ApiDonationDonation[]
      meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } }
    }
    allDonations.push(...(json.data ?? []))
    pageCount = json.meta?.pagination?.pageCount ?? 1
    page += 1
  } while (page <= pageCount)

  const donations = { data: allDonations }
  

  // Fetch previous period donations if needed (all pages)
  let previousPeriodDonations: ApiDonationDonation[] = []
  if (shouldFetchPreviousPeriod && previousPeriodStartDate && startDate) {
    const previousPeriodBaseQuery = {
      populate: {
        cause: {
          populate: "*",
        },
      },
      filters: {
        users_permissions_user: {
          documentId: {
            $eq: user.user.documentId,
          },
        },
        createdAt: {
          $gte: previousPeriodStartDate.toISOString(),
          $lte: startDate.toISOString(),
        },
      },
    }

    let prevPage = 1
    let prevPageCount = 1
    do {
      const prevQuery = {
        ...previousPeriodBaseQuery,
        pagination: { page: prevPage, pageSize },
      }
      const prevRes = await fetch(
        `${useRuntimeConfig().public.STRAPI_API}/donations?${qs.stringify(prevQuery)}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${useRuntimeConfig().STRAPI_API_KEY_BACKEND}`,
          },
        }
      )
      if (!prevRes.ok) {
        throw createError({
          statusCode: prevRes.status,
          statusMessage: prevRes.statusText,
        })
      }
      const prevJson = (await prevRes.json()) as APIResponseCollection<"api::donation.donation"> & {
        data: ApiDonationDonation[]
        meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } }
      }
      previousPeriodDonations.push(...(prevJson.data ?? []))
      prevPageCount = prevJson.meta?.pagination?.pageCount ?? 1
      prevPage += 1
    } while (prevPage <= prevPageCount)
  }

  const conversionRates = await fetch("https://open.er-api.com/v6/latest/USD", {
    headers: {
      "Content-Type": "application/json",
    },
  }).then(async (res) => {
    return (await res.json()).rates as {
      [key: string]: number
    }
  })

  // Calculate stats for current period
  const currentStats = calculateStats(donations.data, conversionRates)

  // Calculate stats for previous period (always calculate, even if empty)
  // If shouldFetchPreviousPeriod is false, use empty stats (all zeros)
  const previousPeriodStats = shouldFetchPreviousPeriod
    ? calculateStats(previousPeriodDonations, conversionRates)
    : {
        totalDonations: 0,
        totalAmountUSD: 0,
        totalAmountMYR: 0,
        byCategory: [],
        byCountry: [],
      }

  // Calculate percentage changes
  const calculatePercentageChange = (
    current: number,
    previous: number
  ): number => {
    if (previous === 0) {
      return current > 0 ? 100 : 0
    }
    const change = ((current - previous) / previous) * 100
    return Number(change.toFixed(2))
  }

  const percentageChange = {
    totalDonations: calculatePercentageChange(
      currentStats.totalDonations,
      previousPeriodStats.totalDonations
    ),
    totalAmountUSD: calculatePercentageChange(
      currentStats.totalAmountUSD,
      previousPeriodStats.totalAmountUSD
    ),
    totalAmountMYR: calculatePercentageChange(
      currentStats.totalAmountMYR,
      previousPeriodStats.totalAmountMYR
    ),
  }

  const response = {
    totalDonations: currentStats.totalDonations as number,
    totalAmountUSD: currentStats.totalAmountUSD as number,
    totalAmountMYR: currentStats.totalAmountMYR as number,
    byCategory: currentStats.byCategory,
    byCountry: currentStats.byCountry,
    donationStatsLastPeriod: {
      totalDonations: previousPeriodStats.totalDonations as number,
      totalAmountUSD: previousPeriodStats.totalAmountUSD as number,
      totalAmountMYR: previousPeriodStats.totalAmountMYR as number,
      byCategory: previousPeriodStats.byCategory,
      byCountry: previousPeriodStats.byCountry,
    },
    percentageChange,
  }

  return response
})
