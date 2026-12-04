<script setup lang="ts">
import Content from '@/components/ui/Content.vue'
import { useGettext } from 'vue3-gettext'
import { useQuery } from '@/composables/queries'
import { computed, ref, watch } from 'vue'
import { formattedData, markedText } from '@/functions/functions'
import { ArrowLeft } from '@lucide/vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import { Spinner } from '@/components/ui/shadcn/spinner'

const { $gettext } = useGettext()
const props = defineProps({
    id: String,
    type: String,
})

const query = useQuery('video', { videoId: props.id! })
const { result, loading } = query
const body = ref('')
watch(
    result,
    async (newResult) => {
        if (!newResult) return
        body.value = await markedText(newResult.video?.description ?? '')
    },
    { immediate: true },
)
</script>

<template>
    <Content>
        <Spinner v-if="loading" class="size-[5rem] text-primary" :label="$gettext('Loading')" />
        <div v-if="!loading && !result">
            <h2>{{ $gettext('We could not find this video.') }}</h2>
            <RouterLink :to="{ name: 'videos' }" class="link flex flex-row">
                <ArrowLeft />
                {{ $gettext('View all videos') }}
            </RouterLink>
        </div>
        <div v-else class="grid grid-cols-1 lg:grid-cols-8 gap-5">
            <div class="lg:col-span-4 xl:col-span-5">
                <SectionCard :name="result?.video?.title!">
                    <template #content>
                        <iframe
                            class="w-full aspect-video"
                            :src="result?.video?.embedUrl!"
                            frameborder="0"
                            allowfullscreen
                        />
                    </template>
                </SectionCard>
            </div>
            <div class="col-span-1 lg:col-span-4 xl:col-span-3">
                <SectionCard :name="$gettext('Description')">
                    <template #info> </template>
                    <template #content>
                        <div v-html="body" class="text"></div>
                        <div v-if="result?.video?.datePublished" class="text-meta pt-2">
                            {{ formattedData(result.video.datePublished) }}
                        </div>
                        <RouterLink class="link flex flex-row mt-2" :to="{ name: 'videos' }">
                            <ArrowLeft />
                            {{ $gettext('Return to videos') }}
                        </RouterLink>
                    </template>
                </SectionCard>
            </div>
        </div>
    </Content>
</template>
