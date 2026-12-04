<template>
    <!-- A shared or stale link can name an activity that no longer exists; without this the
         query rejects and the page renders nothing at all. -->
    <template v-if="!loading && !queryItem">
        <h2>{{ $gettext('We could not find this activity.') }}</h2>
        <RouterLink :to="{ name: 'activities' }" class="link flex flex-row">
            <ArrowLeft />{{ $gettext('View all activities') }}
        </RouterLink>
    </template>
    <template v-else>
        <h1>{{ title }}</h1>
        <PicturesBy :photographers="photographers" />

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            <template
                v-if="queryItem?.photos && !loading"
                v-for="(photo, index) in queryItem.photos"
                :key="photo"
            >
                <img
                    class="aspect-square w-full cursor-pointer rounded object-cover"
                    v-if="photo?.thumbMedium"
                    v-image-error
                    :src="`${mediaUrl}${photo?.thumbMedium}`"
                    @click="showImage(index)"
                />
            </template>
            <template v-if="loading" v-for="_ in 5 * 4">
                <div class="aspect-square rounded">
                    <Skeleton class="h-full" />
                </div>
            </template>
        </div>
        <VueEasyLightbox
            v-if="queryItem?.photos"
            :visible="visible"
            :imgs="imagePhotosUrls()"
            :index="currentIndex"
            @hide="handleHide"
        />

        <RouterLink
            class="link flex flex-row"
            :to="{ name: 'singleactivities', params: { id: queryItem?.id } }"
        >
            <ArrowLeft />{{ $gettext('Go to activity') }}
        </RouterLink>
    </template>
</template>

<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'
import { computed, ref } from 'vue'
import VueEasyLightbox from 'vue-easy-lightbox'
import { useGettext } from 'vue3-gettext'
import { useQuery } from '@/composables/queries'
import { Skeleton } from '@/components/ui/shadcn/skeleton'
import PicturesBy from '../photos/PicturesBy.vue'

const { $gettext } = useGettext()
const props = defineProps(['id'])

const { result, refetch, loading } = useQuery('photosActivities', { id: props.id })
const queryResults = computed(() => result.value?.activity)
const queryItem = computed(() => (queryResults.value ? queryResults.value : null))
const title = computed(() => queryResults.value?.summary)

type EasyLightboxImage = {
    src: string
    title?: string
    alt?: string
}

const visible = ref(false)
const currentIndex = ref(0)
const imageUrls = ref<EasyLightboxImage[]>([])
const mediaUrl = import.meta.env.VITE_AMELIE_MEDIA_URL

const photographers = computed(() => {
    return Array.from(new Set(queryItem.value?.photos.map((x) => x.owner?.name)))
})

const imagePhotosUrls = () => {
    if (queryResults.value?.photos) {
        imageUrls.value = queryResults.value.photos.map((photo) => {
            return {
                src: `${mediaUrl}${photo.thumbLarge}`,
                title: `${$gettext('Photo by ')}${photo.owner?.name ?? ''}. ${$gettext('If you want to have this photo removed, please contact the board')}`,
            }
        })
    }
    return imageUrls.value
}

const showImage = (index: number) => {
    currentIndex.value = index
    visible.value = true
}

const handleHide = () => {
    visible.value = false
}
</script>
