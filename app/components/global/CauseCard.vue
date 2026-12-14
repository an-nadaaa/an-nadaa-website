<template>
  <Card
    :class="`relative p-0 px-4 py-1 pt-4 pb-4 transition transform bg-white rounded-lg shadow-md `"
  >
    <AspectRatio class="relative" :ratio="3 / 2">
      <div v-if="cause.isFeatured && route.path !== '/'">
        <div
          class="absolute top-0 right-0 px-2 py-1 text-sm text-white rounded-tr-lg rounded-bl-lg bg-primary"
        >
          Featured
        </div>
      </div>
      <img
        :src="
          cause.thumbnail?.formats?.medium?.url ||
          cause.thumbnail?.url ||
          placeholderImg
        "
        alt=""
        class="object-cover w-full h-full rounded-lg"
      />
    </AspectRatio>
    <div class="flex flex-col flex-1">
      <div class="pt-2">
        <div class="flex flex-wrap gap-2">
          <p
            v-for="(category, index) in cause.categories.map(
              (category: any) => category.title
            )"
            :key="index"
            class="px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded-full w-fit"
          >
            {{ category }}
          </p>
        </div>

        <h3 class="mt-2 text-lg font-normal">{{ cause.title }}</h3>
      </div>

      <!-- Pinned to the bottom so progress, amount and status line up across a row -->
      <div class="pt-2 mt-auto">
        <template v-if="isProject">
          <p class="mt-1 text-sm font-light">
            {{ cause.goalDetails[0].projectDescription }}
          </p>
          <p class="my-2 text-sm font-semibold text-gray-800">
            ${{ cause.raisedAmount?.toLocaleString() }}
            Raised
          </p>
        </template>
        <template v-else>
          <div class="flex items-center space-x-3 w-full">
            <Progress
              :model-value="
                (() => {
                  const percent = Math.round(
                    (cause.raisedAmount / cause.goalDetails[0].goalAmount) * 100
                  )
                  return Number.isFinite(percent) ? percent : 100
                })()
              "
              class="h-[5px]"
            ></Progress>
            <p>
              {{
                (() => {
                  const percent = Math.round(
                    (cause.raisedAmount / cause.goalDetails[0].goalAmount) * 100
                  )
                  if (!Number.isFinite(percent)) return 100
                  return Math.min(percent, 100)
                })()
              }}%
            </p>
          </div>
          <p class="my-2 text-sm text-gray-800">
            ${{ cause.raisedAmount?.toLocaleString() }} of ${{
              cause.goalDetails[0].goalAmount?.toLocaleString()
            }}
            Raised
          </p>
        </template>
        <div class="flex overflow-x-hidden mt-2 space-x-2">
          <Badge
            :variant="
              cause.causeStatus === 'Funded'
                ? 'campaign-funded'
                : 'campaign-ongoing'
            "
            class="px-2"
          >
            {{ cause.causeStatus === "Funded" ? "Funded" : "Ongoing" }}
          </Badge>

          <p
            v-if="isZakatCompatible"
            class="px-2 py-1 text-xs text-green-600 bg-green-100 rounded-full min-w-max"
          >
            Zakat
          </p>

          <p
            v-for="(tag, index) in cause.tags"
            :key="index"
            :class="`px-2 py-1 text-xs text-${tag.color}-600  bg-${tag.color}-100 rounded-full min-w-max`"
          >
            {{ tag.value }}
          </p>
        </div>
      </div>
    </div>
    <!-- {{ cause }} -->
  </Card>
</template>

<script setup lang="ts">
import Progress from "../ui/progress/Progress.vue"
import type { ApiCauseCause } from "~~/types/strapi/contentTypes"
import placeholderImg from "~/assets/media/img/placeholder.png"

const route = useRoute()
const props = defineProps({
  cause: {
    type: Object as () => ApiCauseCause["attributes"],
    required: true,
  },
})

const isProject = props.cause.goalDetails[0].__component === "cause.project"
const isZakatCompatible = computed(
  () => (props.cause as { isZakatCompatible?: boolean }).isZakatCompatible === true
)

// type Cause = {
//   title: string
//   categories: string[]
//   images: Object[]
//   amountRaised: number
//   goalAmount: number
//   status: string
//   tags: string[]
// }

// defineProps({
//   title: {
//     type: String,
//     required: true, // Add if it's required
//     default: "Default Title", // Optional, add default value if needed
//   },
//   categoryTags: {
//     type: Array<string>,
//     required: true,
//   },
//   image: {
//     type: String,
//     required: false,
//     default: "default-image.png",
//   },
//   amountRaised: {
//     type: Number,
//     required: true,
//     default: 0,
//   },
//   goalAmount: {
//     type: Number,
//     required: true,
//     default: 1000,
//   },
//   status: {
//     type: String,
//     required: true,
//   },
//   tags: {
//     type: Array<string>,
//     required: false,
//     default: () => [],
//   },
// })
</script>

<style>
* {
  /* outline: 1px solid red; */
}
</style>
