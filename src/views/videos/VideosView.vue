<script setup lang="ts">
import Content from '@/components/ui/Content.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import { computed } from 'vue'
import { useGettext } from 'vue3-gettext'
const { $gettext } = useGettext()
import Pagination from '@/components/ui/Pagination.vue'
import { usePagedQuery } from '@/composables/queries'
import TileCard from '@/components/ui/TileCard.vue'

const { rows, loading, result } = usePagedQuery('videos', { rows: 20 })
const videos = computed(() => result.value?.videos?.results?.filter((c) => !!c) ?? [])
</script>

<template>
    <Content>
        <SectionCard :name="$gettext('Videos')">
            <template #content>
                <div
                    class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 pb-4"
                >
                    <template v-if="loading">
                        <TileCard
                            v-for="_ in rows"
                            :key="`skeleton-${_}`"
                            loading
                            aspect="4/3"
                            show-media
                        />
                    </template>
                    <template v-else>
                        <TileCard
                            v-for="video in videos"
                            :key="video.videoId"
                            :image="video.thumbnailUrl"
                            :title="video.title ?? ''"
                            :date="video.datePublished"
                            aspect="4/3"
                            :to="{
                                name: 'singlevideo',
                                params: { id: video.videoId, type: video.videoType },
                            }"
                        />
                    </template>
                </div>
                <p v-if="!loading && !videos.length" class="m-0 pb-4">
                    {{ $gettext('There are no videos yet.') }}
                </p>
                <Pagination />
            </template>
        </SectionCard>
    </Content>
</template>
