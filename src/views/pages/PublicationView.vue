<script setup lang="ts">
import Content from '@/components/ui/Content.vue'
import SectionCard from '@/components/ui/SectionCard.vue'
import { computed, ref, watch } from 'vue'
import { useGettext } from 'vue3-gettext'
const { $gettext } = useGettext()
import { publicationUrl } from '@/functions/functions.ts'
import Pagination from '@/components/ui/Pagination.vue'
import { usePagedQuery } from '@/composables/queries'
import TileCard from '@/components/ui/TileCard.vue'

const type = ref<string | undefined>(undefined)
const { rows, loading, startOver, result } = usePagedQuery('publicationOverview', {
    rows: 50,
    variables: { type: type.value },
})
const queryItems = computed(() => result.value?.publications?.results)
const types = computed(() => result.value?.publicationTypes?.map((p) => p?.typeName) ?? [])

// A filter asks a different question, so the list starts over with it.
watch(type, (value) => startOver({ type: value }))
</script>

<template>
    <Content>
        <SectionCard :name="$gettext('Publications')">
            <template #info>
                <Select
                    v-model="type"
                    :options="types"
                    showClear
                    :placeholder="$gettext('Filter...')"
                    class="w-full"
                >
                    <template #value>
                        <div class="flex items-center p-1">
                            {{ type ? type : $gettext('Filter...') }}
                        </div>
                    </template>
                    <template #option="slotProps">
                        <div class="flex items-center">
                            {{ slotProps.option }}
                        </div>
                    </template>
                </Select>
            </template>
            <template #content>
                <div
                    class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 pb-4"
                >
                    <template v-if="loading">
                        <TileCard
                            v-for="_ in rows"
                            :key="`skeleton-${_}`"
                            loading
                            aspect="a4"
                            show-media
                            :skeleton-title-lines="1"
                        />
                    </template>
                    <template v-else>
                        <TileCard
                            v-for="item in queryItems"
                            :key="item?.id"
                            :image="item?.thumbnail"
                            :title="item?.name ?? ''"
                            :date="item?.datePublished"
                            aspect="a4"
                            placeholder="/images/placeholder/book.svg"
                            :href="publicationUrl(item?.file!)"
                        />
                    </template>
                </div>
                <Pagination />
            </template>
        </SectionCard>
    </Content>
</template>
