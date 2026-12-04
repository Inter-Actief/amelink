<template>
    <Carousel class="w-full" :opts="{ loop: true }" :plugins="[autoplay]" @init-api="onApi">
        <CarouselContent class="ml-0">
            <CarouselItem
                v-for="(item, index) in queryResults"
                :key="index"
                class="basis-full pl-0"
            >
                <div
                    class="relative flex h-[24rem] w-full items-end justify-center overflow-hidden md:h-[28rem] lg:h-[32rem]"
                >
                    <img
                        class="h-full w-full animate-[panUp_7s_ease-in-out_infinite_alternate] object-cover object-bottom"
                        v-image-error
                        :alt="item.summary ?? ''"
                        :src="imageSrc(randomItem(item.photos)?.thumbLarge)"
                    />
                    <!-- The caption sits on the photograph, on its own scrim:
                         every colour here is over media, so it is not a theme
                         surface. -->
                    <!-- The loading slide has no activity to go to, so it must not be a link:
                         an href here is a dead /activities/0/photos for the whole load. -->
                    <component
                        :is="item.id ? RouterLink : 'div'"
                        class="absolute bottom-0 left-0 w-full bg-black/50 pb-2 pt-1 text-inherit no-underline"
                        v-bind="
                            item.id
                                ? { to: { name: 'singleactivitiesphotos', params: { id: item.id } } }
                                : {}
                        "
                    >
                        <div class="mb-1 px-3 text-section font-bold text-white">
                            {{ item.summary }}
                        </div>
                        <p class="px-3 text-meta text-white">{{ formattedData(item.begin) }}</p>
                    </component>
                </div>
            </CarouselItem>
        </CarouselContent>

        <CarouselPrevious
            class="left-4 size-[4rem] border-0 bg-primary text-primary-foreground hover:bg-primary-600 hover:text-primary-foreground dark:bg-primary dark:hover:bg-primary-600"
        />
        <CarouselNext
            class="right-4 size-[4rem] border-0 bg-primary text-primary-foreground hover:bg-primary-600 hover:text-primary-foreground dark:bg-primary dark:hover:bg-primary-600"
        />
    </Carousel>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { computed, ref } from 'vue'
import Autoplay from 'embla-carousel-autoplay'
import { formattedData } from '@/functions/functions.ts'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/navigation'
import { useQuery } from '@/composables/queries'
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from '@/components/ui/shadcn/carousel'
import type { UnwrapRefCarouselApi } from '@/components/ui/shadcn/carousel/interface'

/** The hero needs four fields; the placeholder slide needs the same shape. */
type SliderActivity = {
    id?: string | number | null
    summary?: string | null
    begin?: string | null
    photos: Array<{ thumbLarge?: string | null } | null>
}

const limit = ref(50)

// TODO: Actually filter on activities with pictures
const { result } = useQuery('homepageSlider', { limit: limit.value, beginDate: new Date() })

/**
 * Every slide has its own hero image, so the slow pan has to start again when a
 * slide becomes the visible one rather than run on a timer of its own.
 */
function onApi(api: UnwrapRefCarouselApi | undefined) {
    api?.on('select', () => {
        const image = api.slideNodes()[api.selectedScrollSnap()]?.querySelector('img')

        if (!image) {
            return
        }

        image.style.animation = 'none'
        void image.offsetHeight
        image.style.animation = ''
    })
}

const queryResults = computed<SliderActivity[]>(() => {
    const items =
        result.value?.activities?.results
            .filter((activity) => (activity?.photos ?? []).length > 0)
            .map((activity) => ({
                id: activity!.id,
                summary: activity!.summary,
                begin: activity!.begin,
                photos: activity!.photos ?? [],
            })) ?? []

    // The hero reserves its box while the query runs, so the page does not
    // jump by its height when the photographs arrive.
    return items.length
        ? items
        : [
              {
                  id: 0,
                  summary: 'Loading...',
                  begin: new Date().toISOString(),
                  photos: [{ thumbLarge: null }],
              },
          ]
})

const autoplay = Autoplay({ delay: 7000, stopOnInteraction: false })

const randomItem = (items: SliderActivity['photos']) => {
    return items[Math.floor(Math.random() * items.length)]
}

const imageSrc = (src: string | null | undefined) => {
    if (!src) {
        return '/src/assets/images/placeholder.jpg'
    }

    return `${import.meta.env.VITE_AMELIE_MEDIA_URL}${src}`
}
</script>
